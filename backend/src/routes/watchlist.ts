import { Router } from 'express';
import { prisma } from '../config/db.js';
import { getStockByIdOrSymbol } from '../services/analysis.js';
const r=Router();
async function defaultList(){ let w=await prisma.watchlist.findFirst({where:{userId:'default',isDefault:true}}); if(!w) w=await prisma.watchlist.create({data:{name:'My Watchlist',userId:'default',isDefault:true}}); return w; }
r.get('/',async(_req,res)=>{ const w=await defaultList(); const items=await prisma.watchlistItem.findMany({where:{watchlistId:w.id},include:{stock:{include:{exchange:true,market:true}}},orderBy:{addedAt:'asc'}}); res.json({watchlist:w,items}); });
r.post('/items',async(req,res)=>{ const key=req.body.symbol||req.body.stockId||req.body.code; const s=await getStockByIdOrSymbol(String(key)); if(!s) return res.status(404).json({error:'Stock not found'}); const w=await defaultList(); const item=await prisma.watchlistItem.upsert({where:{watchlistId_stockId:{watchlistId:w.id,stockId:s.id}},update:{},create:{watchlistId:w.id,stockId:s.id,note:req.body.note||null}}); res.json(item); });
r.delete('/items/:stockId',async(req,res)=>{ const w=await defaultList(); const s=await getStockByIdOrSymbol(req.params.stockId); const sid=s?.id||req.params.stockId; await prisma.watchlistItem.deleteMany({where:{watchlistId:w.id,stockId:sid}}); res.json({ok:true}); });
export default r;
