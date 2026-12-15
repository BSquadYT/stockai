import { Router } from 'express';
import { prisma } from '../config/db.js';
import { syncNews } from '../services/sync.js';
const r=Router();
r.get('/',async(req,res)=>{
  const page=Math.max(1,parseInt(req.query.page as string||'1')), size=Math.min(50,parseInt(req.query.pageSize as string||'20'));
  const q=(req.query.q as string||'').trim(), category=req.query.category as string, stockId=req.query.stock as string, live=req.query.live==='1', keyword=(req.query.keyword as string||q||'A股');
  if(live){ try{ await syncNews(keyword, stockId||undefined); }catch{ /* ignore live fetch errors */ } }
  const where:any={}; if(category) where.category=category; if(stockId) where.stockLinks={some:{stockId}}; if(q) where.OR=[{title:{contains:q}},{summary:{contains:q}}];
  const [total,rows]=await Promise.all([prisma.news.count({where}),prisma.news.findMany({where,skip:(page-1)*size,take:size,orderBy:{publishedAt:'desc'},include:{source:true,stockLinks:{include:{stock:true}}}})]);
  res.json({total,page,pageSize:size,data:rows});
});
r.post('/sync',async(req,res)=>{ const n=await syncNews((req.body?.keyword as string)||'A股'); res.json({saved:n}); });
export default r;
