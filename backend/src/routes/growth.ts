import { Router } from 'express';
import { getStockByIdOrSymbol, getBars, latestFin, analyzeStock } from '../services/analysis.js';
import { growthScenarios } from '../services/quant.js';
import { prisma } from '../config/db.js';
const r=Router();
r.post('/:key/estimate',async(req,res)=>{
  const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'});
  let bars=await getBars(s.id,1500);
  if(bars.length<30){ try{ const {ensureStockQuotes}=await import('../services/stockSyncHelpers.js'); await ensureStockQuotes(s,500); bars=await getBars(s.id,1500); }catch{ /* ignore fetch errors */ } }
  const fin=await latestFin(s.id); const a=await analyzeStock(s); const est=growthScenarios(s,fin,bars,a.quant);
  // News context (does not override fundamentals)
  const news=await prisma.news.findMany({where:{stockLinks:{some:{stockId:s.id}}},orderBy:{publishedAt:'desc'},take:8});
  const payload={stock:{id:s.id,symbol:s.symbol,nameCn:s.nameCn,code:s.code},estimate:est,quant:a.quant,latestFinancial:fin,news:news.map(n=>({title:n.title,url:n.url,publishedAt:n.publishedAt})),calculatedAt:new Date().toISOString(),disclaimer:'Statistical scenario analysis only. Not financial advice. No future price is guaranteed.'};
  if(!est.insufficient){ const e:any=est; await prisma.growthEstimate.create({data:{stockId:s.id,bullishScenario:JSON.stringify(e.horizons),neutralScenario:JSON.stringify(e.horizons),bearishScenario:JSON.stringify(e.horizons),horizons:JSON.stringify(e.horizons),methodology:e.methodology,assumptions:JSON.stringify(e.assumptions),dataQuality:e.dataQuality,keyDrivers:JSON.stringify(a.quant.factors),keyRisks:JSON.stringify(a.quant.risks),overallConfidence:a.quant.confidence||0}}); }
  res.json(payload);
});
r.get('/:key/estimate',async(req,res)=>{ const s=await getStockByIdOrSymbol(req.params.key); if(!s) return res.status(404).json({error:'Stock not found'}); const bars=await getBars(s.id,1500); const fin=await latestFin(s.id); const a=await analyzeStock(s); res.json({estimate:growthScenarios(s,fin,bars,a.quant),quant:a.quant,stock:s}); });
export default r;
