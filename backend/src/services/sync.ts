import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import * as em from './eastmoney.js';
import { enrichBars } from './quant.js';
import crypto from 'crypto';

export async function ensureRefData(){
  const exchanges=[['SSE','Shanghai Stock Exchange','上海证券交易所','CNY'],['SZSE','Shenzhen Stock Exchange','深圳证券交易所','CNY'],['BSE','Beijing Stock Exchange','北京证券交易所','CNY'],['HKEX','Hong Kong Stock Exchange','香港交易所','HKD'],['US','US Exchanges','美国交易所','USD']];
  for(const [code,name,nameCn,currency] of exchanges) await prisma.exchange.upsert({where:{code},update:{name,nameCn,currency},create:{code,name,nameCn,currency}});
  const markets:[string,string,string,string][]=[['SSE_MAIN','SSE Main Board','上证主板','SSE'],['STAR','STAR Market','科创板','SSE'],['SZSE_MAIN','SZSE Main Board','深证主板','SZSE'],['CHINEXT','ChiNext','创业板','SZSE'],['BSE','BSE','北交所','BSE'],['HKEX_MAIN','HKEX Main Board','港股主板','HKEX'],['US','US Listed','美股上市','US']];
  for(const [code,name,nameCn,ex] of markets){ const e=await prisma.exchange.findUnique({where:{code:ex}}); if(e) await prisma.market.upsert({where:{code},update:{name,nameCn},create:{code,name,nameCn,exchangeId:e.id}}); }
  await prisma.newsSource.upsert({where:{code:'EASTMONEY'},update:{},create:{code:'EASTMONEY',name:'Eastmoney',nameCn:'东方财富',baseUrl:'https://www.eastmoney.com'}});
}
const exchId=async(code:string)=>(await prisma.exchange.findUnique({where:{code}}))!.id;
export function exchangeForCode(code:string){
  if(code.startsWith('920')||code.startsWith('8')||code.startsWith('4')) return {exchange:'BSE',market:'BSE'};
  if(code.startsWith('688')||code.startsWith('689')) return {exchange:'SSE',market:'STAR'};
  if(code.startsWith('6')||code.startsWith('900')) return {exchange:'SSE',market:'SSE_MAIN'};
  if(code.startsWith('30')) return {exchange:'SZSE',market:'CHINEXT'};
  return {exchange:'SZSE',market:'SZSE_MAIN'};
}

export async function syncStockList(includeHK=true){
  await ensureRefData(); const start=Date.now(); let total=0,ok=0,failed=0;
  const EX:Record<string,string>={}; for(const e of await prisma.exchange.findMany()) EX[e.code]=e.id;
  const MK:Record<string,string>={}; for(const m of await prisma.market.findMany()) MK[m.code]=m.id;
  const log=await prisma.dataSyncLog.create({data:{syncType:'STOCK_LIST',source:'EASTMONEY',status:'RUNNING'}});
  try{
    // A-shares via Sina Market Center (hs_a = all A-shares incl. SSE/SZSE/BSE/STAR/ChiNext)
    let page=1; const pz=100; let reported=0;
    // eslint-disable-next-line no-constant-condition
    while(true){
      const diff=await em.fetchSinaPage(page,pz); if(!diff.length) break; reported+=diff.length;
      for(const d of diff){ try{ const code=String(d.code); const inf=exchangeForCode(code); const symbol=`${inf.exchange==='SSE'?'SH':inf.exchange==='SZSE'?'SZ':'BJ'}${code}`;
        const mktcap=d.mktcap?Math.round(+d.mktcap*10000):null;
        await prisma.stock.upsert({where:{symbol},update:{nameCn:d.name,latestPrice:d.trade?+d.trade:null,latestChangePct:d.changepercent!=null?+d.changepercent:null,latestAmount:d.amount?+d.amount:null,latestVolume:d.volume?BigInt(Math.round(+d.volume)):null,marketCap:mktcap,peRatio:d.per!=null?+d.per:null,pbRatio:d.pb!=null?+d.pb:null,lastDataUpdate:new Date(),dataQuality:'MEDIUM',status:/ST|退/.test(d.name)?'ST':'ACTIVE'},create:{code,symbol,nameCn:d.name,nameShort:d.name,exchangeId:EX[inf.exchange],marketId:MK[inf.market],latestPrice:d.trade?+d.trade:null,latestChangePct:d.changepercent!=null?+d.changepercent:null,latestAmount:d.amount?+d.amount:null,latestVolume:d.volume?BigInt(Math.round(+d.volume)):null,marketCap:mktcap,peRatio:d.per!=null?+d.per:null,pbRatio:d.pb!=null?+d.pb:null,lastDataUpdate:new Date(),dataQuality:'MEDIUM'}}); ok++; }catch(e){ failed++; } }
      total+=diff.length; logger.info(`A-share sync (Sina) page ${page} imported=${total}`); page++; if(page>200||diff.length<pz) break;
    }
    let hkTotal=0;
    if(includeHK){ try{ let p=1,rep=Infinity; while(hkTotal<rep&&p<=30){ const res=await em.fetchHKPage(p,pz); rep=res.total||0; const diff=res.diff||[]; if(!diff.length) break; for(const d of diff){ try{ const code=String(d.f12).padStart(5,'0'); const symbol=`HK${code}`; await prisma.stock.upsert({where:{symbol},update:{nameCn:d.f14,industry:d.f100||null,latestPrice:d.f2==='-'?null:d.f2,latestChangePct:d.f3==='-'?null:d.f3,marketCap:d.f20==='-'?null:d.f20,peRatio:d.f9==='-'?null:d.f9,pbRatio:d.f23==='-'?null:d.f23,lastDataUpdate:new Date()},create:{code,symbol,nameCn:d.f14,industry:d.f100||null,exchangeId:EX['HKEX'],marketId:MK['HKEX_MAIN'],latestPrice:d.f2==='-'?null:d.f2,latestChangePct:d.f3==='-'?null:d.f3,marketCap:d.f20==='-'?null:d.f20,peRatio:d.f9==='-'?null:d.f9,pbRatio:d.f23==='-'?null:d.f23,lastDataUpdate:new Date()}}); ok++; }catch{failed++;} } hkTotal+=diff.length; p++; } }catch(e:any){ logger.warn(`HK sync failed: ${e.message}`); } }
    await prisma.dataSyncLog.update({where:{id:log.id},data:{status:'COMPLETED',recordsTotal:total+hkTotal,recordsSuccess:ok,recordsFailed:failed,completedAt:new Date(),durationMs:Date.now()-start}});
    return {aShareReported:reported,aImported:total,hkImported:hkTotal,ok,failed,durationMs:Date.now()-start};
  }catch(e:any){ await prisma.dataSyncLog.update({where:{id:log.id},data:{status:'FAILED',errorMessage:e.message,completedAt:new Date(),durationMs:Date.now()-start,recordsFailed:failed}}); throw e; }
}

export async function ensureStockQuotes(stock:any,limit=500){
  const secid=em.secidFor(stock.code,stock.exchange?.code||'',stock.market?.code);
  const bars=await em.fetchKlines(secid,limit); if(!bars.length) return 0;
  const enriched=enrichBars(bars as any);
  // upsert in chunks to update indicators
  for(let i=0;i<enriched.length;i+=100){ const chunk=enriched.slice(i,i+100);
    await Promise.all(chunk.map((b:any)=>prisma.dailyQuote.upsert({where:{stockId_tradeDate:{stockId:stock.id,tradeDate:new Date(b.date)}},update:{open:b.open,high:b.high,low:b.low,close:b.close,volume:BigInt(Math.round(b.volume)),amount:b.amount||null,changePct:b.changePct,change:b.change,amplitude:b.amplitude,turnoverRate:b.turnoverRate,ma5:num(b.ma5),ma10:num(b.ma10),ma20:num(b.ma20),ma50:num(b.ma50),ma200:num(b.ma200),rsi14:num(b.rsi14),macd:num(b.macd),macdSignal:num(b.macdSignal),macdHist:num(b.macdHist),bbUpper:num(b.bbUpper),bbMiddle:num(b.bbMiddle),bbLower:num(b.bbLower)},create:{stockId:stock.id,tradeDate:new Date(b.date),open:b.open,high:b.high,low:b.low,close:b.close,volume:BigInt(Math.round(b.volume)),amount:b.amount||null,changePct:b.changePct,change:b.change,amplitude:b.amplitude,turnoverRate:b.turnoverRate,ma5:num(b.ma5),ma10:num(b.ma10),ma20:num(b.ma20),ma50:num(b.ma50),ma200:num(b.ma200),rsi14:num(b.rsi14),macd:num(b.macd),macdSignal:num(b.macdSignal),macdHist:num(b.macdHist),bbUpper:num(b.bbUpper),bbMiddle:num(b.bbMiddle),bbLower:num(b.bbLower)}})));
  }
  const last=enriched[enriched.length-1]; await prisma.stock.update({where:{id:stock.id},data:{latestPrice:last.close,latestChangePct:(last as any).changePct,lastDataUpdate:new Date()}});
  return enriched.length;
}
const num=(v:any)=> (v==null||isNaN(v))?null:+Number(v).toFixed(4);

export async function syncFinancials(stock:any){
  const ex=stock.exchange?.code; const suffix=ex==='SSE'?'SH':ex==='HKEX'?'HK':'SZ'; const secu=`${stock.code}.${suffix}`;
  const rows=await em.fetchFinancials(secu); let saved=0;
  for(const r of rows){ const d=new Date(r.REPORT_DATE); const year=d.getFullYear(), month=d.getMonth()+1; const period=month<=3?1:month<=6?2:month<=9?3:4; const type=r.REPORT_TYPE?.includes('年报')?'ANNUAL':r.REPORT_TYPE?.includes('中报')?'SEMI_ANNUAL':'QUARTERLY';
    const rev=r.TOTALOPERATEREVE??r.OPERATE_INCOME_PK; const np=r.PARENTNETPROFIT??r.NETPROFIT_PK; const eq=r.totalEquity??r.TOTAL_EQUITY_PK; const liab=r.LIABILITY; const ta=r.TOTAL_ASSETS_PK??r.totalAssets;
    const data:any={revenue:rev??null,netProfitParent:np??null,netProfit:r.NETPROFIT??np??null,eps:r.EPSJB??null,totalAssets:ta??null,totalEquity:eq??null,totalLiabilities:liab??(ta!=null&&eq!=null?ta-eq:null),roe:r.ROEJQ??null,roa:r.ZZCJLL??null,grossMargin:r.XSMLL??null,netMargin:r.XSJLL??null,debtToEquity:eq&&liab?liab/eq:(r.CQBL??null),currentRatio:r.LD??null,quickRatio:r.SD??null,operatingCashFlow:r.NETCASH_OPERATE_PK??null,investingCashFlow:r.NETCASH_INVEST_PK??null,financingCashFlow:r.NETCASH_FINANCE_PK??null,revenueGrowthYoY:r.TOTALOPERATEREVETZ??null,netProfitGrowthYoY:r.PARENTNETPROFITTZ??null,epsGrowthYoY:r.EPSJBTZ??null,revenueGrowthQoQ:r.DJD_TOI_QOQ??null,netProfitGrowthQoQ:r.DJD_DPNP_QOQ??null,publishDate:r.NOTICE_DATE?new Date(r.NOTICE_DATE):null,rawJson:JSON.stringify({kcfj:r.KCFJCXSYJLR,bps:r.BPS}).slice(0,2000),dataQuality:'HIGH'};
    if(data.freeCashFlow==null&&data.operatingCashFlow!=null&&data.investingCashFlow!=null) data.freeCashFlow=data.operatingCashFlow+data.investingCashFlow;
    await prisma.financialStatement.upsert({where:{stockId_reportType_fiscalYear_fiscalPeriod:{stockId:stock.id,reportType:type,fiscalYear:year,fiscalPeriod:period}},update:data,create:{stockId:stock.id,reportType:type,fiscalYear:year,fiscalPeriod:period,reportDate:d,...data}}); saved++; }
  // update cached ratios on stock from latest
  if(rows.length){ const r=rows[0]; await prisma.stock.update({where:{id:stock.id},data:{eps:r.EPSJB??undefined,bps:r.BPS??undefined,roe:r.ROEJQ??undefined,roa:r.ZZCJLL??undefined,grossMargin:r.XSMLL??undefined,netMargin:r.XSJLL??undefined,revenueGrowthYoY:r.TOTALOPERATEREVETZ??undefined,profitGrowthYoY:r.PARENTNETPROFITTZ??undefined,dataQuality:'HIGH',lastDataUpdate:new Date()}}); }
  return saved;
}

export async function syncCompanyProfile(stock:any){
  const ex=stock.exchange?.code; const suffix=ex==='SSE'?'SH':ex==='HKEX'?'HK':'SZ'; const secu=`${stock.code}.${suffix}`;
  const r=await em.fetchCompanyProfileF10(secu); if(!r) return 0;
  await prisma.stock.update({where:{id:stock.id},data:{
    nameEn:r.ORG_NAME_EN||undefined, industry:r.EM2016||r.INDUSTRYCSRC1||stock.industry||undefined,
    headquarters:r.ADDRESS||undefined, website:r.ORG_WEB?String(r.ORG_WEB).split(',')[0]:undefined,
    listingDate:r.LISTING_DATE?new Date(r.LISTING_DATE):undefined,
    description:r.ORG_PROFILE?String(r.ORG_PROFILE).slice(0,8000):undefined,
    businessScope:r.BUSINESS_SCOPE?String(r.BUSINESS_SCOPE).slice(0,4000):undefined,
    mainProducts:r.MAIN_BUSINESS?String(r.MAIN_BUSINESS).slice(0,4000):undefined,
    totalShares:r.REG_CAPITAL?BigInt(Math.round(+r.REG_CAPITAL*10000)):undefined,
  }});
  return 1;
}
export async function syncIndexes(){
  await ensureRefData(); const data=await em.fetchIndices(); const bySecid=new Map(data.map((d:any)=>[d.secid,d]));
  for(const def of em.INDEX_DEFS){ const exId=await exchId(def.exchange); const live:any=bySecid.get(def.secid); const idx=await prisma.marketIndex.upsert({where:{code:def.code},update:{nameCn:def.nameCn,lastValue:live?.value??undefined,change:live?.change??undefined,changePct:live?.changePct??undefined,amount:live?.amount??undefined,timestamp:live?.timestamp??undefined},create:{code:def.code,secid:def.secid,name:def.name,nameCn:def.nameCn,exchangeId:exId,lastValue:live?.value??null,change:live?.change??null,changePct:live?.changePct??null,amount:live?.amount??null,timestamp:live?.timestamp??null}});
    try{ const bars=await em.fetchIndexKlines(def.secid,250); for(const b of bars){ await prisma.indexDailyValue.upsert({where:{indexId_tradeDate:{indexId:idx.id,tradeDate:new Date(b.date)}},update:{open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume?BigInt(Math.round(b.volume)):null,amount:b.amount||null},create:{indexId:idx.id,tradeDate:new Date(b.date),open:b.open,high:b.high,low:b.low,close:b.close,volume:b.volume?BigInt(Math.round(b.volume)):null,amount:b.amount||null}}); } }catch(e:any){ logger.warn(`index klines ${def.code}: ${e.message}`); }
  }
  return data.length;
}

export async function syncNews(keyword='A股',stockId?:string,_stockLabel?:string){
  await ensureRefData(); const src=await prisma.newsSource.findUnique({where:{code:'EASTMONEY'}}); const items=await em.fetchNews(keyword,1,30); let saved=0;
  for(const it of items){ if(!it.title||!it.url) continue; const hash=crypto.createHash('sha256').update(it.url).digest('hex');
    const news=await prisma.news.upsert({where:{urlHash:hash},update:{title:it.title,summary:it.summary},create:{title:it.title,summary:it.summary,url:it.url,urlHash:hash,sourceId:src!.id,category:'MARKET',publishedAt:it.publishedAt,keywords:it.keywords?.slice(0,500)}});
    if(stockId) await prisma.newsStock.upsert({where:{newsId_stockId:{newsId:news.id,stockId}},update:{},create:{newsId:news.id,stockId}});
    saved++; }
  return saved;
}
export async function companyNewsForStock(stock:any){
  const n=await syncNews(stock.nameCn,stock.id);
  const also=await syncNews(stock.code,stock.id); return n+also;
}
