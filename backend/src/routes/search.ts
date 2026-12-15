import { Router } from 'express';
import { prisma } from '../config/db.js';
const r=Router();
r.get('/',async(req,res)=>{
  const q=(req.query.q as string||'').trim(); const page=Math.max(1,parseInt(req.query.page as string||'1')), size=Math.min(50,parseInt(req.query.pageSize as string||'20'));
  if(!q) return res.json({total:0,data:[],page,pageSize:size});
  const where={OR:[{nameCn:{contains:q}},{nameEn:{contains:q}},{code:{contains:q}},{symbol:{contains:q.toUpperCase()}}]};
  const [total,rows]=await Promise.all([prisma.stock.count({where}),prisma.stock.findMany({where,skip:(page-1)*size,take:size,orderBy:{marketCap:'desc'},include:{exchange:true,market:true}})]);
  res.json({total,page,pageSize:size,data:rows});
});
export default r;
