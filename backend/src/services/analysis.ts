import { prisma } from '../config/db.js';
import { quantScore, growthScenarios, backtest, enrichBars, Bar } from './quant.js';
export async function getStockByIdOrSymbol(key:string){
  return prisma.stock.findFirst({where:{OR:[{id:key},{symbol:key},{code:key}]},include:{exchange:true,market:true}});
}
export async function getBars(stockId:string,limit=1000):Promise<Bar[]>{
  const rows=await prisma.dailyQuote.findMany({where:{stockId},orderBy:{tradeDate:'desc'},take:limit});
  return rows.reverse().map(r=>({date:r.tradeDate.toISOString().slice(0,10),open:r.open,high:r.high,low:r.low,close:r.close,volume:Number(r.volume),amount:r.amount??undefined,changePct:r.changePct??undefined}));
}
export async function latestFin(stockId:string){ return prisma.financialStatement.findFirst({where:{stockId},orderBy:[{fiscalYear:'desc'},{fiscalPeriod:'desc'}]}); }
export function newsSentiment(titles:string[]){
  if(!titles.length) return undefined;
  const pos=['增长','盈利','突破','上涨','回购','分红','中标','订单','提升','改善','超预期','利好']; const neg=['亏损','下滑','下跌','风险','处罚','退市','减持','诉讼','违约','警告','下降'];
  let s=0; for(const t of titles){ pos.forEach(w=>{if(t.includes(w))s+=1}); neg.forEach(w=>{if(t.includes(w))s-=1}); }
  return s/titles.length; // avg net keyword hits per headline, -1..+
}
export async function analyzeStock(stock:any){
  const bars=await getBars(stock.id,1000); const fin=await latestFin(stock.id);
  const news=await prisma.news.findMany({where:{stockLinks:{some:{stockId:stock.id}}},orderBy:{publishedAt:'desc'},take:20});
  const sent=newsSentiment(news.map(n=>n.title));
  const q=quantScore(stock,fin,bars,sent);
  return {quant:q, barsCount:bars.length, latestFin:fin, newsCount:news.length, newsSentiment:sent};
}
export async function topOpportunities(limit=20, exchangeCode?:string, marketCode?:string){
  const stocks=await prisma.stock.findMany({where:{...(exchangeCode?{exchange:{code:exchangeCode}}:{}),...(marketCode?{market:{code:marketCode}}:{})},orderBy:{marketCap:'desc'},take:600,include:{exchange:true,market:true}});
  const out:any[]=[];
  // Analyze in batches; stocks without bars/fin still scored partially (confidence low) but ranking requires at least price or fin cached metrics.
  for(let i=0;i<stocks.length;i+=25){ const batch=stocks.slice(i,i+25);
    const res=await Promise.all(batch.map(async(s)=>{ try{ const a=await analyzeStock(s); return {stock:s, a}; }catch{ return null; } }));
    for(const r of res){ if(!r) continue; const q=r.a.quant; if(isNaN(q.overallScore)) continue; out.push({stock:r.stock, overallScore:q.overallScore, growthScore:q.growthScore, financialHealthScore:q.financialHealthScore, valuationScore:q.valuationScore, momentumScore:q.momentumScore, riskScore:q.riskScore, confidence:q.confidence, factors:q.factors, risks:q.risks, revenueGrowthYoY:r.a.latestFin?.revenueGrowthYoY??r.stock.revenueGrowthYoY, profitGrowthYoY:r.a.latestFin?.netProfitGrowthYoY??r.stock.profitGrowthYoY, barsCount:r.a.barsCount, hasFinancials:!!r.a.latestFin}); }
    if(out.length>=limit*3) break;
  }
  out.sort((a,b)=>b.overallScore-a.overallScore);
  return out.slice(0,limit);
}
export { growthScenarios, backtest, enrichBars };
