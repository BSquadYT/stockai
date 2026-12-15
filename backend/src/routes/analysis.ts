import { Router } from 'express';
import { prisma } from '../config/db.js';
import { topOpportunities, getStockByIdOrSymbol, analyzeStock, getBars } from '../services/analysis.js';
import { backtest } from '../services/quant.js';
const r=Router();
r.get('/top-opportunities',async(req,res)=>{ const limit=Math.min(50,parseInt(req.query.limit as string||'10')); const data=await topOpportunities(limit,req.query.exchange as string,req.query.market as string); res.json({data:JSON.parse(JSON.stringify(data,(k,v)=>typeof v==='bigint'?v.toString():v)),calculatedAt:new Date().toISOString(),methodology:'Weighted quantitative scores (Growth 28%, Health 24%, Momentum 20%, Valuation 16%; missing components renormalized). Not based solely on daily price change.'}); });
r.get('/rankings',async(req,res)=>{
  const type=(req.query.type as string||'gainers');
  const order:any={gainers:{latestChangePct:'desc'},losers:{latestChangePct:'asc'},active:{latestAmount:'desc'},growth:{revenueGrowthYoY:'desc'},profit:{profitGrowthYoY:'desc'},undervalued:{peRatio:'asc'}}[type]||{latestChangePct:'desc'};
  const where:any={}; if(type==='undervalued') where.peRatio={gt:0}; if(type==='growth') where.revenueGrowthYoY={not:null}; if(type==='profit') where.profitGrowthYoY={not:null};
  const rows=await prisma.stock.findMany({where,orderBy:order,take:20,include:{exchange:true,market:true,financials:{orderBy:{reportDate:'desc'},take:1}}});
  res.json(rows);
});
r.get('/industries',async(req,res)=>{
  const rows=await prisma.$queryRawUnsafe(`SELECT industry, COUNT(*) as count, AVG(latestChangePct) as avgChangePct, AVG(revenueGrowthYoY) as avgRevGrowth, AVG(profitGrowthYoY) as avgProfitGrowth, SUM(marketCap) as totalMarketCap FROM stocks WHERE industry IS NOT NULL GROUP BY industry ORDER BY avgChangePct DESC LIMIT 30`) as any[];
  res.json(rows.map((x:any)=>({...x,count:Number(x.count),avgChangePct:x.avgChangePct?Number(x.avgChangePct):null,totalMarketCap:x.totalMarketCap?Number(x.totalMarketCap):null})));
});
r.get('/stock/:key/backtest',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const bars=await getBars(s.id,1500); const idx=await prisma.marketIndex.findFirst({where:{code:'000001'}}); let bench:any[]=[]; if(idx){ const rows=await prisma.indexDailyValue.findMany({where:{indexId:idx.id},orderBy:{tradeDate:'asc'},take:1500}); bench=rows.map(x=>({date:x.tradeDate.toISOString().slice(0,10),open:x.open,high:x.high,low:x.low,close:x.close,volume:Number(x.volume||0)})); } res.json({stock:s.symbol,result:backtest(bars,bench)}); });
r.get('/stock/:key',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const a=await analyzeStock(s); res.json({stock:s,...a}); });
export default r;
