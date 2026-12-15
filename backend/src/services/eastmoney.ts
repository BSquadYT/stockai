import axios from 'axios';
const UA={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36','Referer':'https://quote.eastmoney.com/'};
const http=axios.create({timeout:25000,headers:UA});
// Retry transient network errors (Eastmoney frequently resets sockets)
http.interceptors.response.use(undefined, async (err:any)=>{
  const cfg=err.config; if(!cfg||cfg.__retryCount>=4||err.response) return Promise.reject(err);
  cfg.__retryCount=(cfg.__retryCount||0)+1;
  await new Promise(r=>setTimeout(r,600*cfg.__retryCount));
  return http(cfg);
});
export function secidFor(code:string,exchangeCode:string,_marketCode?:string){
  // Eastmoney secid market: 1=SH, 0=SZ/BJ, 116=HK, 105/106=US
  if(exchangeCode==='HKEX') return `116.${code}`;
  if(exchangeCode==='SSE') return `1.${code}`;
  return `0.${code}`;
}
export function exchangeFor(code:string, emMarket:number){
  // emMarket f13: 1=SH,0=SZ
  if(code.startsWith('920')||code.startsWith('8')||code.startsWith('4')) return {exchange:'BSE',market:'BSE'};
  if(emMarket===1) return code.startsWith('688')||code.startsWith('689')?{exchange:'SSE',market:'STAR'}:{exchange:'SSE',market:'SSE_MAIN'};
  return code.startsWith('300')||code.startsWith('301')?{exchange:'SZSE',market:'CHINEXT'}:{exchange:'SZSE',market:'SZSE_MAIN'};
}
export async function fetchSinaPage(pn:number,pz=100,node='hs_a'){
  const {data}=await http.get('https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData',{headers:{Referer:'https://finance.sina.com.cn'},params:{page:pn,num:pz,sort:'code',asc:1,node,symbol:'',_s_r_a:'page'}});
  return Array.isArray(data)?data:[];
}
export async function fetchAStockPage(pn:number,pz=100,fs='m:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048'){
  const {data}=await http.get('https://82.push2.eastmoney.com/api/qt/clist/get',{params:{pn,pz,po:1,np:1,fltt:2,invt:2,fid:'f12',fs,fields:'f12,f13,f14,f100,f2,f3,f6,f20,f21,f9,f23,f124'}});
  return data?.data||{total:0,diff:[]};
}
export async function fetchHKPage(pn:number,pz=100){
  // Try HK main board via Eastmoney market 128
  const {data}=await http.get('https://82.push2.eastmoney.com/api/qt/clist/get',{params:{pn,pz,po:1,np:1,fltt:2,invt:2,fid:'f12',fs:'m:128+t:3,m:128+t:4',fields:'f12,f13,f14,f100,f2,f3,f6,f20,f21,f9,f23,f124'}});
  return data?.data||{total:0,diff:[]};
}
export async function fetchKlinesSina(secid:string,limit=600){
  const [mkt,code]=secid.split('.'); const sym=`${mkt==='1'?'sh':mkt==='0'?'sz':'bj'}${code}`;
  const {data}=await http.get('https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketData.getKLineData',{headers:{Referer:'https://finance.sina.com.cn'},params:{symbol:sym,scale:240,ma:'no',datalen:Math.min(limit,1023)}});
  if(!Array.isArray(data)) return [];
  return data.map((b:any)=>({date:b.day,open:+b.open,close:+b.close,high:+b.high,low:+b.low,volume:+b.volume,amount:undefined,amplitude:undefined,changePct:undefined,change:undefined,turnoverRate:undefined})).filter((b:any)=>!isNaN(b.close));
}
export async function fetchKlines(secid:string,limit=500){
  // Sina first: reliable from this network, up to 1023 daily bars (~4 years).
  // Eastmoney push2his frequently resets sockets; used as fallback / for deeper history on demand.
  try{
    const sina=await fetchKlinesSina(secid,Math.min(limit,1023));
    if(sina.length>=Math.min(limit,1023)*0.8) return sina;
    if(sina.length>=300 && limit<=1023) return sina;
  }catch{ /* fall through */ }
  const end=new Date().toISOString().slice(0,10).replace(/-/g,'');
  const {data}=await http.get('https://push2his.eastmoney.com/api/qt/stock/kline/get',{params:{secid,fields1:'f1,f2,f3,f4,f5,f6',fields2:'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',klt:101,fqt:1,beg:'19900101',end,lmt:limit}});
  const kl=data?.data?.klines||[];
  return kl.map((s:string)=>{ const p=s.split(','); return {date:p[0],open:+p[1],close:+p[2],high:+p[3],low:+p[4],volume:+p[5],amount:+p[6],amplitude:+p[7],changePct:+p[8],change:+p[9],turnoverRate:+p[10]}; }).filter((b:any)=>!isNaN(b.close));
}
export async function fetchIndices(){
  const ids=['1.000001','0.399001','0.399006','1.000688','0.899050','116.HSI','116.HSTECH'];
  const {data}=await http.get('https://82.push2.eastmoney.com/api/qt/ulist.np/get',{params:{fltt:2,invt:2,fields:'f2,f3,f4,f12,f13,f14,f6,f124',secids:ids.join(',')}});
  return (data?.data?.diff||[]).map((d:any)=>({code:d.f12,secid:`${d.f13}.${d.f12}`,name:d.f14,value:d.f2,change:d.f4,changePct:d.f3,amount:d.f6,timestamp:d.f124?new Date(d.f124*1000):undefined, market:d.f13}));
}
export async function fetchIndexKlines(secid:string,limit=250){
  try{
    const end=new Date().toISOString().slice(0,10).replace(/-/g,'');
    const {data}=await http.get('https://push2his.eastmoney.com/api/qt/stock/kline/get',{params:{secid,fields1:'f1,f2,f3,f4,f5,f6',fields2:'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61',klt:101,fqt:0,beg:'19900101',end,lmt:limit}});
    const kl=data?.data?.klines||[];
    const bars=kl.map((s:string)=>{ const p=s.split(','); return {date:p[0],open:+p[1],close:+p[2],high:+p[3],low:+p[4],volume:+p[5],amount:+p[6]}; });
    if(bars.length) return bars;
  }catch{ /* fall through */ }
  try{ const bars=await fetchKlinesSina(secid,limit); return bars.map((b:any)=>({date:b.date,open:b.open,close:b.close,high:b.high,low:b.low,volume:b.volume,amount:undefined})); }catch{ return []; }
}
export async function fetchFinancials(secuCode:string){ // e.g. 600000.SH / 000001.SZ / 00700.HK
  const {data}=await http.get('https://datacenter-web.eastmoney.com/api/data/v1/get',{params:{reportName:'RPT_F10_FINANCE_MAINFINADATA',columns:'ALL',quoteColumns:'',filter:`(SECUCODE="${secuCode}")`,pageNumber:1,pageSize:24,sortTypes:-1,sortColumns:'REPORT_DATE',source:'HSF10',client:'PC'}});
  return data?.result?.data||[];
}
export async function fetchCompanyProfileF10(secuCode:string){
  const {data}=await http.get('https://datacenter-web.eastmoney.com/api/data/v1/get',{params:{reportName:'RPT_F10_BASIC_ORGINFO',columns:'ALL',filter:`(SECUCODE="${secuCode}")`,pageNumber:1,pageSize:1,source:'HSF10',client:'PC'}});
  return data?.result?.data?.[0]||null;
}
export async function fetchCompanyProfile(secid:string){
  try{ const {data}=await http.get('https://push2.eastmoney.com/api/qt/stock/get',{params:{fltt:2,invt:2,fields:'f57,f58,f84,f85,f127,f116,f117,f189,f190,f191,f192,f193,f194,f195,f196,f197,f198,f199,f167,f168,f162,f163,f164,f165,f166,f169,f170',secid}});
    return data?.data||null; }catch{ return null; }
}
export async function fetchNews(keyword='',page=1,pageSize=20){
  // Eastmoney search API (public web endpoint)
  try{
    const cb='jQuery'; const url=`https://search-api-web.eastmoney.com/search/jsonp?cb=${cb}&param=${encodeURIComponent(JSON.stringify({uid:'',keyword:keyword||'A股',type:['cmsArticleWebOld'],client:'web',clientType:'web',clientVersion:'curr',param:{cmsArticleWebOld:{searchScope:'default',sort:'time',pageIndex:page,pageSize,preTag:'',postTag:''}}}))}`;
    const {data}=await http.get(url,{responseType:'text'});
    const m=String(data).match(/jQuery\((.*)\)$/s); const j=JSON.parse(m?m[1]:data);
    const raw=j?.result?.cmsArticleWebOld; const arts=Array.isArray(raw)?raw:(raw?.list||[]);
    return arts.map((a:any)=>({title:(a.title||'').replace(/<[^>]+>/g,''), summary:(a.content||'').replace(/<[^>]+>/g,'').slice(0,500), url:a.url, source:a.mediaName||'东方财富', publishedAt:a.date?new Date(a.date):new Date(), keywords:a.keywords||''}));
  }catch(e){ return []; }
}
export const INDEX_DEFS=[
 {code:'000001',secid:'1.000001',nameCn:'上证指数',name:'SSE Composite',exchange:'SSE'},
 {code:'399001',secid:'0.399001',nameCn:'深证成指',name:'SZSE Component',exchange:'SZSE'},
 {code:'399006',secid:'0.399006',nameCn:'创业板指',name:'ChiNext Index',exchange:'SZSE'},
 {code:'000688',secid:'1.000688',nameCn:'科创50',name:'STAR 50',exchange:'SSE'},
 {code:'899050',secid:'0.899050',nameCn:'北证50',name:'BSE 50',exchange:'BSE'},
 {code:'HSI',secid:'116.HSI',nameCn:'恒生指数',name:'Hang Seng Index',exchange:'HKEX'},
 {code:'HSTECH',secid:'116.HSTECH',nameCn:'恒生科技指数',name:'Hang Seng TECH',exchange:'HKEX'},
];
