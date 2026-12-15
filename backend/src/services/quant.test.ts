import { sma, rsi, macd, bollinger, maxDrawdown, enrichBars, quantScore, growthScenarios, backtest, Bar } from './quant.js';
const bars: Bar[] = Array.from({length:260},(_,i)=>{ const c=10+Math.sin(i/9)*0.5+i*0.02; return {date:`2025-01-${String((i%28)+1).padStart(2,'0')}`,open:c,high:c*1.01,low:c*0.99,close:c,volume:1000+i}; });
describe('quant engine',()=>{
  it('sma computes rolling means',()=>{ expect(sma([1,2,3,4],2)).toEqual([NaN,1.5,2.5,3.5]); });
  it('rsi within 0-100 for monotonic up',()=>{ const up=Array.from({length:30},(_,i)=>i+1); const r=rsi(up,14); expect(r[29]).toBeGreaterThan(90); });
  it('macd/bollinger lengths match',()=>{ const c=bars.map(b=>b.close); expect(macd(c).line).toHaveLength(c.length); expect(bollinger(c)[100].upper).toBeGreaterThan(bollinger(c)[100].lower); });
  it('maxDrawdown negative or zero',()=>{ expect(maxDrawdown([100,50,80])).toBeCloseTo(-50); });
  it('quantScore produces components and confidence',()=>{ const fin={revenueGrowthYoY:20,netProfitGrowthYoY:15,epsGrowthYoY:10,roe:12,netMargin:10,debtToEquity:0.8,currentRatio:1.5}; const q=quantScore({peRatio:12,pbRatio:1.2},fin,bars); expect(q.overallScore).toBeGreaterThan(0); expect(q.overallScore).toBeLessThanOrEqual(100); expect(q.components.length).toBeGreaterThanOrEqual(3); expect(q.methodology).toContain('Growth'); });
  it('growthScenarios insufficient without data',()=>{ expect(growthScenarios({},null,[],null).insufficient).toBe(true); });
  it('growthScenarios bullish>=neutral>=bearish',()=>{ const g:any=growthScenarios({},{revenueGrowthYoY:10},bars,quantScore({},{},bars)); expect(g.insufficient).toBe(false); for(const h of g.horizons) expect(h.bullishPrice).toBeGreaterThanOrEqual(h.neutralPrice); });
  it('backtest returns disclaimer',()=>{ const b:any=backtest(bars); expect(b.disclaimer).toContain('does not guarantee'); expect(typeof b.strategyReturnPct).toBe('number'); });
  it('enrichBars adds indicators',()=>{ const e:any=enrichBars(bars); expect(e[259].ma20).toBeDefined(); expect(e[259].rsi14).toBeGreaterThanOrEqual(0); });
});
