import { Router } from 'express';
import { prisma } from '../config/db.js';
import { syncIndexes } from '../services/sync.js';
const r=Router();
r.get('/',async(_req,res)=>{ let rows=await prisma.marketIndex.findMany({orderBy:{sortOrder:'asc'},include:{exchange:true}}); if(!rows.length){ try{await syncIndexes(); rows=await prisma.marketIndex.findMany({include:{exchange:true}});}catch{ /* ignore sync errors */ } } res.json(rows.map(x=>({...x,volume:x.volume?.toString()}))); });
r.post('/sync',async(_req,res)=>{ const n=await syncIndexes(); res.json({synced:n}); });
r.get('/:code/history',async(req,res)=>{ const rows=await prisma.indexDailyValue.findMany({where:{index:{code:req.params.code}},orderBy:{tradeDate:'desc'},take:250}); res.json(rows.reverse()); });
export default r;
