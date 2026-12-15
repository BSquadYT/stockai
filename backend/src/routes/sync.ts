import { Router } from 'express';
import { prisma } from '../config/db.js';
import { syncStockList, syncIndexes, syncNews, ensureStockQuotes, syncFinancials, syncCompanyProfile } from '../services/sync.js';
import { getStockByIdOrSymbol } from '../services/analysis.js';
const r=Router();
r.get('/status',async(_req,res)=>{
  const [stocks,quotes,fins,news,logs,indexes]=await Promise.all([
    prisma.stock.groupBy({by:['exchangeId'],_count:{_all:true}}),
    prisma.dailyQuote.count(), prisma.financialStatement.count(), prisma.news.count(),
    prisma.dataSyncLog.findMany({orderBy:{startedAt:'desc'},take:10}),
    prisma.marketIndex.count()]);
  const ex=await prisma.exchange.findMany(); const map=new Map(ex.map(e=>[e.id,e.code]));
  const perExchange:any={}; stocks.forEach((s:any)=>{ const c=map.get(s.exchangeId)||s.exchangeId; perExchange[c]=(perExchange[c]||0)+s._count._all; });
  res.json({perExchange,totalStocks:stocks.reduce((a:any,b:any)=>a+b._count._all,0),dailyQuotes:quotes,financials:fins,news,indexes,recentLogs:logs});
});
r.post('/stocks',async(_req,res)=>{ try{ const out=await syncStockList(true); res.json(out); }catch(e:any){ res.status(502).json({error:e.message}); } });
r.post('/indexes',async(_req,res)=>{ const n=await syncIndexes(); res.json({synced:n}); });
r.post('/news',async(req,res)=>{ const n=await syncNews(req.body?.keyword||'A股'); res.json({saved:n}); });
r.post('/stock/:key/quotes',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const n=await ensureStockQuotes(s,parseInt(req.body?.limit||'500')); res.json({saved:n}); });
r.post('/stock/:key/financials',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const n=await syncFinancials(s); res.json({saved:n}); });
// Bulk: quotes+financials for top N by market cap (for Dashboard/analysis coverage)
r.post('/quotes-top',async(req,res)=>{
  const n=Math.min(300,parseInt(req.body?.n||'100')); const barsN=Math.min(1023,parseInt(req.body?.bars||'400'));
  const stocks=await prisma.stock.findMany({orderBy:{marketCap:'desc'},take:n,include:{exchange:true,market:true}});
  let q=0,ok=0; for(const s of stocks){ try{ const c=await ensureStockQuotes(s,barsN); q+=c; if(c>0) ok++; }catch{ /* ignore per-stock errors */ } }
  res.json({stocks:stocks.length,withQuotes:ok,quotes:q});
});
r.post('/profiles-top',async(req,res)=>{
  const n=Math.min(500,parseInt(req.body?.n||'100')); const stocks=await prisma.stock.findMany({orderBy:{marketCap:'desc'},take:n,include:{exchange:true,market:true}});
  let ok=0; for(const s of stocks){ try{ ok+=await syncCompanyProfile(s); }catch{ /* ignore per-stock errors */ } }
  res.json({stocks:stocks.length,profiles:ok});
});
r.post('/bulk-top',async(req,res)=>{
  const n=Math.min(300,parseInt(req.body?.n||'100')); const stocks=await prisma.stock.findMany({orderBy:{marketCap:'desc'},take:n,include:{exchange:true,market:true}});
  let q=0,f=0;
  for(const s of stocks){ try{q+=await ensureStockQuotes(s,250);}catch{ /* ignore per-stock errors */ } try{f+=await syncFinancials(s);}catch{ /* ignore per-stock errors */ } }
  res.json({stocks:stocks.length,quotes:q,financialStatements:f});
});
export default r;
