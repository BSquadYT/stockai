import { Router } from 'express';
import { prisma } from '../config/db.js';
import { getStockByIdOrSymbol, getBars, analyzeStock } from '../services/analysis.js';
import { enrichBars } from '../services/quant.js';
import { ensureStockQuotes, syncFinancials, companyNewsForStock, syncCompanyProfile } from '../services/stockSyncHelpers.js';
const r=Router();
const pub=(s:any)=> s?{...s,totalShares:s.totalShares?.toString(),floatShares:s.floatShares?.toString(),latestVolume:s.latestVolume?.toString()}:s;
r.get('/',async(req,res)=>{
  const page=Math.max(1,parseInt(req.query.page as string||'1')), size=Math.min(100,parseInt(req.query.pageSize as string||'20'));
  const q=(req.query.q as string||'').trim(); const exchange=req.query.exchange as string; const market=req.query.market as string; const industry=req.query.industry as string;
  const where:any={}; if(q) where.OR=[{nameCn:{contains:q}},{nameEn:{contains:q}},{code:{contains:q}},{symbol:{contains:q.toUpperCase()}}];
  if(exchange) where.exchange={code:exchange}; if(market) where.market={code:market}; if(industry) where.industry=industry;
  const [total,rows]=await Promise.all([prisma.stock.count({where}),prisma.stock.findMany({where,skip:(page-1)*size,take:size,orderBy:[{marketCap:'desc'}],include:{exchange:true,market:true}})]);
  res.json({total,page,pageSize:size,pages:Math.ceil(total/size),data:rows.map(pub)});
});
r.get('/industries',async(_req,res)=>{ const rows=await prisma.stock.groupBy({by:['industry'],_count:{_all:true},where:{industry:{not:null}},orderBy:{_count:{industry:'desc'}}}); res.json(rows.filter(x=>x.industry)); });
r.get('/exchanges',async(_req,res)=>{ const rows=await prisma.exchange.findMany({include:{_count:{select:{stocks:true}}}}); res.json(rows); });
r.get('/:key',async(req,res)=>{
  let s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'});
  if(!s.description){ try{ await syncCompanyProfile(s); s=await getStockByIdOrSymbol(req.params.key); }catch{ /* ignore sync errors */ } }
  if(!s) return res.status(404).json({error:'Stock not found'});
  const [fin,stockNews]=await Promise.all([prisma.financialStatement.findMany({where:{stockId:s.id},orderBy:[{fiscalYear:'desc'},{fiscalPeriod:'desc'}],take:16}),prisma.news.findMany({where:{stockLinks:{some:{stockId:s.id}}},orderBy:{publishedAt:'desc'},take:15,include:{source:true}})]);
  res.json({stock:pub(s),financials:fin,news:stockNews,sources:[{name:'东方财富 Eastmoney',url:'https://www.eastmoney.com'}]});
});
r.get('/:key/chart',async(req,res)=>{
  const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'});
  const range=(req.query.range as string||'1Y').toUpperCase();
  let bars=await getBars(s.id,2500);
  if(bars.length<30){ try{ await ensureStockQuotes(s,1200); bars=await getBars(s.id,2500); }catch{ /* ignore sync errors */ } }
  const enriched=enrichBars(bars);
  
  let filtered=enriched;
  if(range==='1D') filtered=enriched.slice(-1); else if(range==='1W') filtered=enriched.slice(-5); else if(range==='1M') filtered=enriched.slice(-22); else if(range==='3M') filtered=enriched.slice(-66); else if(range==='6M') filtered=enriched.slice(-132); else if(range==='1Y') filtered=enriched.slice(-252); else if(range==='5Y') filtered=enriched.slice(-1260);
  const last=enriched[enriched.length-1];
  res.json({symbol:s.symbol,range,available:enriched.length>0,bars:filtered.map(b=>({...b,volume:Number(b.volume)})),latest:last||null,stock:pub(s),note:enriched.length?'Historical daily bars from Eastmoney (adjusted, fqt=1).':'Historical price data unavailable in database and live fetch returned no bars.'});
});
r.get('/:key/financials',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); let fin=await prisma.financialStatement.findMany({where:{stockId:s.id},orderBy:[{fiscalYear:'desc'},{fiscalPeriod:'desc'}]}); if(!fin.length){ try{ await syncFinancials(s); fin=await prisma.financialStatement.findMany({where:{stockId:s.id},orderBy:[{fiscalYear:'desc'},{fiscalPeriod:'desc'}]}); }catch{ /* ignore sync errors */ } } res.json({data:fin,stock:pub(s)}); });
r.post('/:key/sync',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'});
  const out:any={}; try{ out.quotes=await ensureStockQuotes(s,500); }catch(e:any){ out.quotesError=e.message; }
  try{ out.financials=await syncFinancials(s); }catch(e:any){ out.financialsError=e.message; }
  try{ out.profile=await syncCompanyProfile(s); }catch(e:any){ out.profileError=e.message; }
  try{ out.news=await companyNewsForStock(s); }catch(e:any){ out.newsError=e.message; }
  res.json(out);
});
r.get('/:key/analysis',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const a=await analyzeStock(s); res.json({stock:pub(s),...a,calculatedAt:new Date().toISOString()}); });
export default r;
