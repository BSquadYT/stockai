import { Router } from 'express';
import { prisma } from '../config/db.js';
const r=Router();
r.get('/',async(_req,res)=>{ try{ await prisma.$queryRaw`SELECT 1`; res.json({status:'ok',db:'ok',time:new Date().toISOString()}); }catch(e:any){ res.status(500).json({status:'error',error:e.message}); } });
export default r;
