// Quantitative engine: transparent, reproducible calculations. No fabricated inputs.
export type Bar = { date: string; open: number; high: number; low: number; close: number; volume: number; amount?: number; changePct?: number };
export const clamp=(v:number,a=0,b=100)=>Math.max(a,Math.min(b,v));
export const mean=(a:number[])=>a.length?a.reduce((s,v)=>s+v,0)/a.length:NaN;
export const stdev=(a:number[])=>{ if(a.length<2) return NaN; const m=mean(a); return Math.sqrt(a.reduce((s,v)=>s+(v-m)**2,0)/(a.length-1)); };
export function sma(closes:number[],n:number){ return closes.map((_,i)=> i+1>=n? mean(closes.slice(i-n+1,i+1)) : NaN); }
export function emaSeries(vals:number[],n:number){ const k=2/(n+1); const out:number[]=[]; let prev=NaN; vals.forEach((v)=>{ prev=isNaN(prev)?v:v*k+prev*(1-k); out.push(prev); }); return out; }
export function rsi(closes:number[],period=14){
  const out:number[] = closes.map(()=>NaN); let gain=0,loss=0;
  for(let i=1;i<closes.length;i++){ const d=closes[i]-closes[i-1]; const g=Math.max(d,0), l=Math.max(-d,0);
    if(i<=period){ gain+=g; loss+=l; if(i===period){ gain/=period; loss/=period; out[i]=loss===0?100:100-100/(1+gain/loss);} }
    else { gain=(gain*(period-1)+g)/period; loss=(loss*(period-1)+l)/period; out[i]=loss===0?100:100-100/(1+gain/loss); } }
  return out;
}
export function macd(closes:number[]){ const e12=emaSeries(closes,12), e26=emaSeries(closes,26); const line=closes.map((_,i)=>e12[i]-e26[i]); const signal=emaSeries(line,9); return {line,signal,hist:line.map((v,i)=>v-signal[i])}; }
export function bollinger(closes:number[],n=20,mult=2){ const mid=sma(closes,n); return closes.map((_,i)=>{ if(isNaN(mid[i])) return {upper:NaN,middle:NaN,lower:NaN}; const sd=stdev(closes.slice(i-n+1,i+1)); return {upper:mid[i]+mult*sd,middle:mid[i],lower:mid[i]-mult*sd}; }); }
export function maxDrawdown(closes:number[]){ let peak=-Infinity,mdd=0; for(const c of closes){ peak=Math.max(peak,c); if(peak>0) mdd=Math.min(mdd,(c-peak)/peak);} return mdd*100; }
export function linearRegression(ys:number[]){ const n=ys.length; if(n<2) return {slope:0,intercept:ys[0]??0,r2:0}; const xs=ys.map((_,i)=>i); const mx=mean(xs),my=mean(ys); let num=0,den=0; xs.forEach((x,i)=>{num+=(x-mx)*(ys[i]-my); den+=(x-mx)**2;}); const slope=den?num/den:0; const intercept=my-slope*mx; const ssTot=ys.reduce((s,y)=>s+(y-my)**2,0); const ssRes=ys.reduce((s,y)=>s+(y-(slope*xs[ys.indexOf(y)]+intercept))**2,0); return {slope,intercept,r2:ssTot?clamp(1-ssRes/ssTot,0,1):0}; }
export function enrichBars(bars:Bar[]){
  const closes=bars.map(b=>b.close); const ma5=sma(closes,5),ma10=sma(closes,10),ma20=sma(closes,20),ma50=sma(closes,50),ma200=sma(closes,200);
  const r=rsi(closes,14), m=macd(closes), bb=bollinger(closes,20,2);
  return bars.map((b,i)=>({...b, ma5:ma5[i],ma10:ma10[i],ma20:ma20[i],ma50:ma50[i],ma200:ma200[i], rsi14:r[i], macd:m.line[i], macdSignal:m.signal[i], macdHist:m.hist[i], bbUpper:bb[i].upper, bbMiddle:bb[i].middle, bbLower:bb[i].lower,
    changePct: i>0? (b.close-closes[i-1])/closes[i-1]*100 : (b.changePct??0), change: i>0? b.close-closes[i-1]:(b.changePct??0)}));
}
export function historicalStats(bars:Bar[]){
  const closes=bars.map(b=>b.close); const rets:number[]=[]; for(let i=1;i<closes.length;i++) if(closes[i-1]) rets.push((closes[i]/closes[i-1]-1)*100);
  const n=closes.length; const ret=(k:number)=> n>k? (closes[n-1]/closes[n-1-k]-1)*100:NaN;
  const vol=stdev(rets);
  // support/resistance: percentiles of lows/highs last 60d
  const lows=bars.slice(-60).map(b=>b.low).sort((a,b)=>a-b), highs=bars.slice(-60).map(b=>b.high).sort((a,b)=>a-b);
  const pct=(arr:number[],p:number)=>arr.length?arr[Math.min(arr.length-1,Math.floor(p*arr.length))]:NaN;
  return { bars:n, period: bars.length? `${bars[0].date} ~ ${bars[bars.length-1].date}`:'', dailyReturn:ret(1), weeklyReturn:ret(5), monthlyReturn:ret(20), yearlyReturn:ret(250),
    avgDailyReturn:mean(rets), volatilityDaily:vol, volatilityAnnualized:isNaN(vol)?NaN:vol*Math.sqrt(252), maxDrawdown:maxDrawdown(closes),
    support:pct(lows,0.1), resistance:pct(highs,0.9), smaTrend: closes.length>=200 && !isNaN(sma(closes,200)[n-1]) ? (closes[n-1]>sma(closes,200)[n-1]?'ABOVE_MA200':'BELOW_MA200'):'INSUFFICIENT' };
}
// Scoring: each component 0-100 from explicit formulas; missing inputs excluded & confidence lowered.
function scoreGrowth(fin:any){ if(!fin) return {score:NaN,parts:{}}; const parts:any={}; if(fin.revenueGrowthYoY!=null) parts.revenueGrowthYoY=clamp(50+fin.revenueGrowthYoY*1.2); if(fin.netProfitGrowthYoY!=null) parts.netProfitGrowthYoY=clamp(50+fin.netProfitGrowthYoY*1.0); if(fin.epsGrowthYoY!=null) parts.epsGrowthYoY=clamp(50+fin.epsGrowthYoY*1.2); const v=Object.values(parts) as number[]; return {score:v.length?mean(v):NaN, parts}; }
function scoreHealth(fin:any){ if(!fin) return {score:NaN,parts:{}}; const parts:any={}; if(fin.roe!=null) parts.roe=clamp(fin.roe*4); if(fin.netMargin!=null) parts.netMargin=clamp(50+fin.netMargin*1.5); if(fin.debtToEquity!=null) parts.debtToEquity=clamp(100-fin.debtToEquity*35); if(fin.currentRatio!=null) parts.currentRatio=clamp(fin.currentRatio*45); const v=Object.values(parts) as number[]; return {score:v.length?mean(v):NaN,parts}; }
function scoreValuation(stock:any,fin:any){ const parts:any={}; const pe=stock.peRatio??fin?.pe; const pb=stock.pbRatio??fin?.pb; if(pe!=null&&pe>0) parts.pe=clamp(100-pe*2.2); if(pb!=null&&pb>0) parts.pb=clamp(100-pb*18); const v=Object.values(parts) as number[]; return {score:v.length?mean(v):NaN,parts}; }
function scoreMomentum(bars:Bar[]){ if(bars.length<21) return {score:NaN,parts:{}}; const c=bars.map(b=>b.close); const e=enrichBars(bars); const last=e[e.length-1]; const parts:any={}; parts.ret20=clamp(50+((c[c.length-1]/c[c.length-21]-1)*100)*1.5); if(!isNaN(last.rsi14)) parts.rsi= last.rsi14>70?clamp(100-(last.rsi14-70)*2): last.rsi14<30?55:clamp(last.rsi14+5); if(!isNaN(last.macdHist)) parts.macdHist= last.macdHist>0?70:35; if(!isNaN(last.ma20)) parts.aboveMA20= c[c.length-1]>last.ma20?68:36; const v=Object.values(parts) as number[]; return {score:mean(v),parts}; }
export function quantScore(stock:any, latestFin:any, bars:Bar[], newsSentimentScore?:number){
  const g=scoreGrowth(latestFin), h=scoreHealth(latestFin), v=scoreValuation(stock,latestFin), m=scoreMomentum(bars);
  const comps:{key:string,label:string,score:number,weight:number,parts:any,formula:string}[]=[
    {key:'growth',label:'Growth',score:g.score,weight:0.28,parts:g.parts,formula:'avg(clamp(50+revYoY*1.2), clamp(50+profitYoY*1.0), clamp(50+epsYoY*1.2))'},
    {key:'health',label:'Financial Health',score:h.score,weight:0.24,parts:h.parts,formula:'avg(clamp(ROE*4), clamp(50+netMargin*1.5), clamp(100-D/E*35), clamp(currentRatio*45))'},
    {key:'valuation',label:'Valuation',score:v.score,weight:0.16,parts:v.parts,formula:'avg(clamp(100-PE*2.2), clamp(100-PB*18))'},
    {key:'momentum',label:'Momentum',score:m.score,weight:0.20,parts:m.parts,formula:'avg(clamp(50+20dRet%*1.5), RSI-adjusted, MACD histogram sign, price vs MA20'},
  ].filter(c=>!isNaN(c.score));
  const wsum=comps.reduce((s,c)=>s+c.weight,0); const overall=wsum? comps.reduce((s,c)=>s+c.score*c.weight,0)/wsum:NaN;
  const stats=bars.length?historicalStats(bars):null;
  const vol=stats?.volatilityAnnualized??NaN; const riskScore=isNaN(vol)?NaN:clamp(100-vol*1.4); // higher = lower risk
  const hasFin=!!latestFin, hasBars=bars.length>=60;
  const confidence=clamp( (hasFin?40:0)+(hasBars?40:bars.length>=20?20:0)+(newsSentimentScore!=null?10:0)+10, 5, 95) * (comps.length/4||0.4);
  const factors:string[]=[]; const risks:string[]=[];
  if(latestFin?.revenueGrowthYoY>0) factors.push(`Revenue YoY ${latestFin.revenueGrowthYoY.toFixed(1)}%`); if(latestFin?.revenueGrowthYoY<0) risks.push(`Revenue YoY ${latestFin.revenueGrowthYoY.toFixed(1)}% (declining)`);
  if(latestFin?.netProfitGrowthYoY>0) factors.push(`Net profit YoY ${latestFin.netProfitGrowthYoY.toFixed(1)}%`); if(latestFin?.netProfitGrowthYoY<0) risks.push(`Net profit YoY ${latestFin.netProfitGrowthYoY.toFixed(1)}%`);
  if(latestFin?.roe!=null&&latestFin.roe>=10) factors.push(`ROE ${latestFin.roe.toFixed(1)}%`); if(latestFin?.debtToEquity!=null&&latestFin.debtToEquity>2.5) risks.push(`Debt/Equity ${latestFin.debtToEquity.toFixed(2)} elevated`);
  if(stats&&!isNaN(stats.maxDrawdown)&&stats.maxDrawdown<-30) risks.push(`Historical max drawdown ${stats.maxDrawdown.toFixed(1)}%`);
  if(stats&&!isNaN(stats.volatilityAnnualized)&&stats.volatilityAnnualized>45) risks.push(`Annualized volatility ${stats.volatilityAnnualized.toFixed(1)}% high`);
  if(!hasFin) risks.push('No financial statement in database — score based on price data only');
  if(bars.length<60) risks.push('Insufficient price history (<60 bars) for reliable statistics');
  if(newsSentimentScore!=null&&newsSentimentScore>0&&latestFin&&latestFin.netProfitGrowthYoY<0) risks.push('Positive news conflicts with deteriorating profit growth — news does not override fundamentals');
  return { overallScore:overall, growthScore:g.score, financialHealthScore:h.score, valuationScore:v.score, momentumScore:m.score, riskScore, confidence, components:comps, factors, risks, stats, methodology:'Overall = weighted avg of available components renormalized. Growth 28%, Health 24%, Momentum 20%, Valuation 16%, (Risk reported separately, not blended). Missing inputs excluded and confidence reduced.', dataPeriod:stats?.period||'' };
}
export function backtest(bars:Bar[], benchmarkBars?:Bar[]){
  // Rule: hold when close>MA20 else cash. Uses prior-day MA20 to avoid look-ahead. 0.1% cost per switch.
  if(bars.length<30) return null; const e=enrichBars(bars); let invested=false, ret=0, wins=0, trades=0, peak=100, equity=100, maxdd=0, investedDays=0;
  const curve:number[]=[];
  for(let i=21;i<e.length;i++){ const signal=!isNaN(e[i-1].ma20)&&e[i-1].close>e[i-1].ma20; if(signal&&!invested){ret-=0.1; invested=true;} if(!signal&&invested){ret-=0.1; invested=false; trades++;} if(invested){ const d=(e[i].close-e[i-1].close)/e[i-1].close*100; ret+=d; if(d>0) wins++; investedDays++; } equity=100*(1+ret/100); curve.push(equity); peak=Math.max(peak,equity); maxdd=Math.min(maxdd,(equity-peak)/peak*100); }
  const buyHold=bars.length>21?(bars[bars.length-1].close/bars[20].close-1)*100:0;
  return { strategyReturnPct:ret, buyHoldReturnPct:buyHold, excessVsBuyHold:ret-buyHold, maxDrawdownPct:maxdd, winRatePct:investedDays?wins/investedDays*100:0, trades, investedDays, totalDays:curve.length, transactionCostAssumption:'0.1% per position change', benchmarkReturnPct: benchmarkBars&&benchmarkBars.length>21?(benchmarkBars[benchmarkBars.length-1].close/benchmarkBars[20].close-1)*100:undefined, disclaimer:'Historical backtest does not guarantee future performance. Survivorship/look-ahead biases minimized by using prior-day signals, but not eliminated.', curve:curve.filter((_,i)=>i%Math.max(1,Math.floor(curve.length/200))===0) };
}
export function growthScenarios(stock:any, latestFin:any, bars:Bar[], q:any){
  if(bars.length<30) return { insufficient:true, reason:'Fewer than 30 daily bars in database. No estimate fabricated.', dataQuality:'LOW' };
  const closes=bars.map(b=>b.close); const stats=historicalStats(bars); const dailyVol=stats.volatilityDaily||1;
  const reg=linearRegression(closes.slice(-120));
  const horizons=[{label:'1M',days:21},{label:'3M',days:63},{label:'6M',days:126},{label:'1Y',days:252}];
  const mk=(days:number)=>{
    const trendDrift = bars.length>=120? (reg.slope*days/closes[closes.length-1]*100) : stats.monthlyReturn||0;
    const finDrift = latestFin?.revenueGrowthYoY!=null? clamp(latestFin.revenueGrowthYoY*0.25,-5,8)*(days/252):0;
    const neutralPct = clamp(trendDrift*0.5+finDrift,-30,40);
    const band = dailyVol*Math.sqrt(days)*1.0; // 1-sigma scenario band
    return { days, neutralPct:+neutralPct.toFixed(2), bullishPct:+(neutralPct+band).toFixed(2), bearishPct:+(neutralPct-band).toFixed(2),
      neutralPrice:+(closes[closes.length-1]*(1+neutralPct/100)).toFixed(3), bullishPrice:+(closes[closes.length-1]*(1+(neutralPct+band)/100)).toFixed(3), bearishPrice:+(closes[closes.length-1]*(1+(neutralPct-band)/100)).toFixed(3) };
  };
  return { insufficient:false, currentPrice:closes[closes.length-1], horizons:horizons.map(h=>({label:h.label,...mk(h.days)})),
    methodology:'Neutral = 0.5×120d linear-trend drift + 0.25×revenueYoY (annualized pro-rated), clamped. Bullish/Bearish = neutral ± 1σ (daily vol × √days). Scenario ranges are statistical illustrations, not predictions or guarantees.',
    assumptions:['Past volatility persists (may not)','Revenue trend persists','No corporate actions','1-sigma band ≈ 68% range under normality (returns are not normal)'],
    confidence:q?.confidence??undefined, stats, regressionSlopePerDay:reg.slope, regressionR2:reg.r2, dataQuality: bars.length>=250&&latestFin?'HIGH':bars.length>=120?'MEDIUM':'LOW' };
}
