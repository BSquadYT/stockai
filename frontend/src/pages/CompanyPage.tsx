import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getStock, getChart, getStockAnalysis, getBacktest, syncStock, estimateGrowth } from '../services/api';
import type { Stock, Financial, NewsItem, Bar as BarT, QuantResult } from '../types';
import PriceChart from '../components/PriceChart';
import { ScoreBar, Loading, ErrBox, PcBadge } from '../components/ui';
import { fmtNum, fmtPct, fmtMoneyCNY, fmtTime } from '../utils/format';
import { useWatchlist } from '../store/watchlist';
import { Star, RefreshCw, Rocket, ExternalLink, BookOpen, Calculator } from 'lucide-react';
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const RANGES = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'ALL'];

export default function CompanyPage() {
  const { key } = useParams();
  const [stock, setStock] = useState<Stock | null>(null);
  const [fins, setFins] = useState<Financial[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [bars, setBars] = useState<BarT[]>([]);
  const [latest, setLatest] = useState<any>(null);
  const [range, setRange] = useState('1Y');
  const [quant, setQuant] = useState<QuantResult | null>(null);
  const [backtest, setBacktest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [estimating, setEstimating] = useState(false);
  const [estimate, setEstimate] = useState<any>(null);
  const [err, setErr] = useState('');
  const wl = useWatchlist();

  const loadAll = async () => {
    if (!key) return;
    const [d, ch, an] = await Promise.all([
      getStock(key).catch(() => null),
      getChart(key, range).catch(() => null),
      getStockAnalysis(key).catch(() => null),
    ]);
    if (!d) { setErr('未找到该公司或后端不可用'); setLoading(false); return; }
    setStock(d.stock); setFins(d.financials || []); setNews(d.news || []);
    if (ch) { setBars(ch.bars || []); setLatest(ch.latest); }
    if (an?.quant) setQuant(an.quant);
    getBacktest(key).then(setBacktest).catch(() => setBacktest(null));
    setLoading(false);
  };
  useEffect(() => { setLoading(true); setEstimate(null); loadAll(); }, [key]); // eslint-disable-line
  useEffect(() => {
    if (!key || !stock) return;
    setChartLoading(true);
    getChart(key, range).then(ch => { setBars(ch.bars || []); setLatest(ch.latest); }).catch(() => {}).finally(() => setChartLoading(false));
  }, [range]); // eslint-disable-line

  const doSync = async () => {
    if (!key) return; setSyncing(true);
    try { setErr(''); await syncStock(key); await loadAll(); } catch (e: any) { setErr(`同步失败: ${e.message}`); }
    setSyncing(false);
  };
  const doEstimate = async () => {
    if (!key) return; setEstimating(true); setErr('');
    try { const r = await estimateGrowth(key); setEstimate(r); document.getElementById('growth-report')?.scrollIntoView({ behavior: 'smooth' }); }
    catch (e: any) { setErr(`估算失败: ${e.message}`); }
    setEstimating(false);
  };

  const scenarioData = useMemo(() => {
    const hs = estimate?.estimate?.horizons; if (!hs?.length) return null;
    return {
      labels: hs.map((h: any) => h.label),
      datasets: [
        { label: '乐观 Bullish %', data: hs.map((h: any) => h.bullishPct), backgroundColor: 'rgba(16,185,129,0.8)' },
        { label: '中性 Neutral %', data: hs.map((h: any) => h.neutralPct), backgroundColor: 'rgba(59,130,246,0.8)' },
        { label: '悲观 Bearish %', data: hs.map((h: any) => h.bearishPct), backgroundColor: 'rgba(239,68,68,0.8)' },
      ],
    };
  }, [estimate]);

  if (loading) return <Loading text="加载公司研究页…" />;
  if (!stock) return <ErrBox msg={err || '公司不存在'} />;

  const inWl = wl.has(stock.symbol);
  const st = quant?.stats || {};
  const stat = (label: string, v: any, suffix = '') => (
    <div className="border border-terminal-border rounded-sm p-3 bg-terminal-bg/40"><div className="text-[11px] text-gray-500">{label}</div><div className="font-mono text-sm text-gray-100 mt-0.5">{v == null || (typeof v === 'number' && isNaN(v)) ? '—' : `${typeof v === 'number' ? fmtNum(v, 2) : v}${suffix}`}</div></div>
  );

  return (
    <div className="space-y-5">
      <Link to="/search" className="text-xs text-gray-500 hover:text-emerald-300">← 返回搜索 | 公司百科</Link>

      {/* Header */}
      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold text-white">{stock.nameCn}</h1>
              <span className="font-mono text-emerald-300">{stock.symbol}</span>
              {stock.industry && <span className="badge badge-info">{stock.industry}</span>}
              {stock.status && stock.status !== 'ACTIVE' && <span className="badge badge-warning">{stock.status}</span>}
            </div>
            {stock.nameEn && <div className="text-sm text-gray-400 mt-0.5">{stock.nameEn}</div>}
            <div className="text-xs text-gray-500 mt-2 flex flex-wrap gap-x-3 gap-y-1">
              <span>{stock.exchange?.nameCn} ({stock.exchange?.code})</span><span>·</span><span>{stock.market?.nameCn}</span>
              {stock.headquarters && <><span>·</span><span>总部: {stock.headquarters}</span></>}
              {stock.listingDate && <><span>·</span><span>上市日期: {String(stock.listingDate).slice(0, 10)}</span></>}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-3xl font-mono font-semibold text-white">{fmtNum(latest?.close ?? stock.latestPrice)}</div>
              <div className="text-sm mt-0.5"><PcBadge v={latest?.changePct ?? stock.latestChangePct} />{latest?.date && <span className="text-gray-600 text-xs ml-2">{latest.date}</span>}</div>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={() => wl.toggle(stock.symbol, stock.id)} className={`btn btn-sm ${inWl ? 'btn-primary' : 'btn-secondary'}`}><Star size={14} fill={inWl ? 'currentColor' : 'none'} />{inWl ? '已自选' : '加入自选'}</button>
              <button onClick={doSync} disabled={syncing} className="btn btn-secondary btn-sm"><RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />{syncing ? '同步中…' : '同步数据'}</button>
            </div>
          </div>
        </div>
        {err && <div className="mt-3 text-sm text-red-300">{err}</div>}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mt-5">
          {[['总市值', fmtMoneyCNY(stock.marketCap)], ['PE (TTM/静态)', fmtNum(stock.peRatio)], ['PB', fmtNum(stock.pbRatio)], ['EPS', fmtNum(stock.eps, 3)], ['每股净资产', fmtNum(stock.bps)], ['ROE', stock.roe != null ? `${fmtNum(stock.roe)}%` : '—']].map(([k, v]) => (
            <div key={k} className="border border-terminal-border rounded-sm p-3 bg-terminal-bg/40"><div className="text-[11px] text-gray-500">{k}</div><div className="font-mono text-sm text-gray-100 mt-0.5">{v}</div></div>
          ))}
        </div>
      </section>

      {/* Mandatory price chart */}
      <section className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h2 className="card-title">历史股价走势 <span className="text-xs text-gray-500 font-normal ml-1">真实行情 · 东方财富/新浪 · 复权日K</span></h2>
          <div className="flex gap-1 flex-wrap">
            {RANGES.map(r => <button key={r} onClick={() => setRange(r)} className={`btn btn-sm ${range === r ? 'btn-primary' : 'btn-secondary'}`}>{r}</button>)}
          </div>
        </div>
        {latest && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-400 mb-3 font-mono">
            <span>收盘 <span className="text-white">{fmtNum(latest.close)}</span></span><span>开盘 {fmtNum(latest.open)}</span><span>最高 {fmtNum(latest.high)}</span><span>最低 {fmtNum(latest.low)}</span>
            <span>涨跌幅 <PcBadge v={latest.changePct} /></span><span>成交量 {fmtNum(latest.volume, 0)}</span>
            {latest.rsi14 != null && !isNaN(latest.rsi14) && <span>RSI14 {fmtNum(latest.rsi14, 1)}</span>}
          </div>
        )}
        {chartLoading ? <div className="h-[340px] flex items-center justify-center text-sm text-gray-500">加载行情中…</div> : <PriceChart bars={bars} />}
        {!bars.length && !chartLoading && <p className="text-xs text-gray-500 mt-2">该公司历史数据暂不可用：数据库无记录且实时源未返回K线（新上市/停牌等）。可点击右上角“同步数据”重试。</p>}
      </section>

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 space-y-5">
          {/* Quant analysis */}
          <section className="panel p-5">
            <h2 className="card-title flex items-center gap-2"><Calculator size={18} className="text-emerald-400" /> 量化分析 <span className="text-xs text-gray-500 font-normal">公式可复现 · 非AI臆测</span></h2>
            {quant ? (
              <div className="grid md:grid-cols-2 gap-6 mt-4">
                <div className="space-y-3">
                  <ScoreBar label="综合评分 Overall" value={quant.overallScore} />
                  <ScoreBar label="成长性 Growth (28%)" value={quant.growthScore} formula="avg(clamp(50+营收同比×1.2), clamp(50+净利润同比×1.0), clamp(50+EPS同比×1.2))" />
                  <ScoreBar label="财务健康 Health (24%)" value={quant.financialHealthScore} formula="avg(clamp(ROE×4), clamp(50+净利率×1.5), clamp(100−资产负债率相关×35), clamp(流动比率×45))" />
                  <ScoreBar label="动量 Momentum (20%)" value={quant.momentumScore} formula="avg(clamp(50+20日涨幅%×1.5), RSI调整, MACD柱符号, 价vsMA20)" />
                  <ScoreBar label="估值 Valuation (16%)" value={quant.valuationScore} formula="avg(clamp(100−PE×2.2), clamp(100−PB×18))" />
                  <ScoreBar label="风险分 Risk (越高越稳健)" value={quant.riskScore} formula="clamp(100 − 年化波动率×1.4)" />
                  <div className="text-xs text-gray-500 pt-1">置信度: <span className="text-emerald-300 font-mono">{fmtNum(quant.confidence, 0)}%</span> · 数据区间: {quant.dataPeriod || '—'}</div>
                </div>
                <div className="space-y-4">
                  <div>
                    <div className="text-sm font-medium text-emerald-300 mb-1.5">积极因素</div>
                    {quant.factors?.length ? <ul className="space-y-1">{quant.factors.map((f, i) => <li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-emerald-500">▸</span>{f}</li>)}</ul> : <p className="text-sm text-gray-500">暂无显著积极因素（基于已同步数据）。</p>}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-amber-300 mb-1.5">风险因素</div>
                    {quant.risks?.length ? <ul className="space-y-1">{quant.risks.map((f, i) => <li key={i} className="text-sm text-gray-300 flex gap-2"><span className="text-amber-500">▸</span>{f}</li>)}</ul> : <p className="text-sm text-gray-500">未识别到显著风险项。</p>}
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed">{quant.methodology}</p>
                </div>
              </div>
            ) : <p className="text-sm text-gray-500 mt-3">暂无量化结果：请点击右上角“同步数据”导入财务与行情后计算。</p>}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
              {stat('日涨幅', st.dailyReturn, '%')}{stat('周涨幅(5日)', st.weeklyReturn, '%')}{stat('月涨幅(20日)', st.monthlyReturn, '%')}{stat('年涨幅(250日)', st.yearlyReturn, '%')}
              {stat('年化波动率', st.volatilityAnnualized, '%')}{stat('最大回撤', st.maxDrawdown, '%')}{stat('支撑位(60日P10低点)', st.support)}{stat('阻力位(60日P90高点)', st.resistance)}
            </div>
            {backtest?.result && (
              <div className="mt-4 border border-terminal-border rounded-md p-4 bg-terminal-bg/40 text-sm">
                <div className="font-medium text-gray-100 mb-2">历史策略回测 (MA20趋势策略, {backtest.result.transactionCostAssumption})</div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2 font-mono text-xs">
                  <span>策略收益 <span className={backtest.result.strategyReturnPct >= 0 ? 'text-emerald-400' : 'text-red-400'}>{fmtPct(backtest.result.strategyReturnPct)}</span></span>
                  <span>买入持有 {fmtPct(backtest.result.buyHoldReturnPct)}</span>
                  <span>最大回撤 {fmtPct(backtest.result.maxDrawdownPct)}</span>
                  <span>胜率 {fmtNum(backtest.result.winRatePct, 1)}% · 交易 {backtest.result.trades}次</span>
                </div>
                <p className="text-[11px] text-gray-600 mt-2">{backtest.result.disclaimer}</p>
              </div>
            )}
          </section>

          {/* Financials */}
          <section className="panel p-5">
            <h2 className="card-title mb-3">财务报表历史</h2>
            <div className="table-container max-h-96 overflow-y-auto">
              <table className="table">
                <thead><tr><th>报告期</th><th>营收</th><th>净利润(归母)</th><th>EPS</th><th>ROE</th><th>净利率</th><th>营收同比</th><th>利润同比</th></tr></thead>
                <tbody>{fins.map(f => (
                  <tr key={f.id}><td className="whitespace-nowrap">{f.fiscalYear} {f.reportType === 'ANNUAL' ? '年报' : f.reportType === 'SEMI_ANNUAL' ? '中报' : `Q${f.fiscalPeriod}`} <span className="text-gray-600 text-[10px]">{String(f.reportDate).slice(0, 10)}</span></td>
                    <td className="font-mono text-xs">{fmtMoneyCNY(f.revenue)}</td><td className="font-mono text-xs">{fmtMoneyCNY(f.netProfitParent ?? f.netProfit)}</td><td className="font-mono">{fmtNum(f.eps, 3)}</td>
                    <td className="font-mono">{f.roe != null ? `${fmtNum(f.roe)}%` : '—'}</td><td className="font-mono">{f.netMargin != null ? `${fmtNum(f.netMargin)}%` : '—'}</td>
                    <td><PcBadge v={f.revenueGrowthYoY} /></td><td><PcBadge v={f.netProfitGrowthYoY} /></td></tr>
                ))}</tbody>
              </table>
            </div>
            {!fins.length && <p className="text-sm text-gray-500">尚无财务报表数据（点击“同步数据”从东方财富F10导入）。</p>}
          </section>
        </div>

        <div className="space-y-5">
          {/* Encyclopedia */}
          <section className="panel p-5">
            <h2 className="card-title flex items-center gap-2"><BookOpen size={18} className="text-emerald-400" /> 公司简介</h2>
            {stock.description ? <p className="text-sm text-gray-300 leading-relaxed mt-3 whitespace-pre-wrap">{stock.description}</p> : <p className="text-sm text-gray-500 mt-3">公司介绍尚未同步（点击“同步数据”从东方财富F10公司资料导入，不编造内容）。</p>}
            {stock.businessScope && <><h3 className="text-sm font-medium text-gray-100 mt-4 mb-1.5">经营范围</h3><p className="text-sm text-gray-400 leading-relaxed">{stock.businessScope}</p></>}
            {stock.mainProducts && <><h3 className="text-sm font-medium text-gray-100 mt-4 mb-1.5">主营业务</h3><p className="text-sm text-gray-400 leading-relaxed">{stock.mainProducts}</p></>}
            <div className="mt-4 pt-3 border-t border-terminal-border text-xs text-gray-500 space-y-1.5">
              <div>信息来源：<a className="text-emerald-400 hover:underline" href="https://www.eastmoney.com" target="_blank" rel="noreferrer">东方财富 Eastmoney <ExternalLink size={11} className="inline" /></a> · 新浪财经行情</div>
              <div>数据更新时间：{fmtTime(stock.lastDataUpdate)} · 数据质量：{stock.dataQuality || '—'}</div>
              {stock.website && <div>公司网站：<a className="text-emerald-400 hover:underline" href={stock.website.startsWith('http') ? stock.website : `https://${stock.website}`} target="_blank" rel="noreferrer">{stock.website}</a></div>}
            </div>
          </section>

          {/* Company news */}
          <section className="panel p-5">
            <h2 className="card-title mb-3">相关新闻</h2>
            <div className="space-y-3">
              {news.map(n => (
                <a key={n.id} href={n.url} target="_blank" rel="noreferrer" className="block group">
                  <div className="text-sm text-gray-200 group-hover:text-emerald-300 transition-colors leading-snug">{n.title}</div>
                  <div className="text-[11px] text-gray-600 mt-0.5">{fmtTime(n.publishedAt)}{n.source?.nameCn ? ` · ${n.source.nameCn}` : ''}</div>
                </a>
              ))}
              {!news.length && <p className="text-sm text-gray-500">暂无该公司新闻（同步后按名称检索东方财富新闻）。</p>}
            </div>
          </section>
        </div>
      </div>

      {/* Estimate growth report */}
      {estimate && (
        <section id="growth-report" className="panel p-5 border-emerald-500/30">
          <h2 className="card-title flex items-center gap-2"><Rocket size={19} className="text-emerald-400" /> 增长估算报告 — {stock.nameCn} ({stock.symbol})</h2>
          {estimate.estimate?.insufficient ? (
            <div className="mt-3 text-sm text-amber-300">数据不足，无法进行可靠估算：{estimate.estimate.reason} 未做任何虚构预测。</div>
          ) : (
            <>
              <div className="grid lg:grid-cols-2 gap-6 mt-4">
                <div>
                  <div className="text-sm text-gray-400 mb-2">情景涨跌幅预测区间（1σ波动带）</div>
                  <div className="h-[260px]">{scenarioData && <Bar data={scenarioData as any} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: '#9CA3AF', font: { size: 11 } } }, tooltip: { backgroundColor: '#0A1018', borderColor: '#1A2633', borderWidth: 1, callbacks: { label: (c: any) => `${c.dataset.label}: ${c.parsed.y > 0 ? '+' : ''}${fmtNum(c.parsed.y)}%` } } }, scales: { x: { ticks: { color: '#9CA3AF' }, grid: { display: false } }, y: { ticks: { color: '#9CA3AF', callback: (v: any) => `${v}%` }, grid: { color: 'rgba(26,38,51,0.6)' } } } }} />}</div>
                </div>
                <div className="table-container self-start">
                  <table className="table">
                    <thead><tr><th>周期</th><th>悲观</th><th>中性</th><th>乐观</th></tr></thead>
                    <tbody>{estimate.estimate.horizons.map((h: any) => (
                      <tr key={h.label}><td className="font-medium text-gray-100">{h.label}</td>
                        <td className="font-mono text-xs text-red-300">{fmtPct(h.bearishPct)}<span className="block text-[10px] text-gray-500">{fmtNum(h.bearishPrice)}</span></td>
                        <td className="font-mono text-xs text-blue-300">{fmtPct(h.neutralPct)}<span className="block text-[10px] text-gray-500">{fmtNum(h.neutralPrice)}</span></td>
                        <td className="font-mono text-xs text-emerald-300">{fmtPct(h.bullishPct)}<span className="block text-[10px] text-gray-500">{fmtNum(h.bullishPrice)}</span></td></tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4 mt-4 text-sm">
                <div><span className="text-gray-400">当前价：</span><span className="font-mono text-white">{fmtNum(estimate.estimate.currentPrice)}</span> · <span className="text-gray-400">置信度：</span><span className="font-mono text-emerald-300">{fmtNum(estimate.estimate.confidence, 0)}%</span> · <span className="text-gray-400">数据质量：</span>{estimate.estimate.dataQuality}</div>
                <div className="text-gray-500 text-xs">计算时间：{fmtTime(estimate.calculatedAt)}</div>
              </div>
              <div className="mt-3">
                <div className="text-sm font-medium text-gray-100 mb-1">方法与假设</div>
                <p className="text-xs text-gray-400 leading-relaxed">{estimate.estimate.methodology}</p>
                <ul className="mt-2 space-y-1">{(estimate.estimate.assumptions || []).map((a: string, i: number) => <li key={i} className="text-xs text-gray-500">· {a}</li>)}</ul>
              </div>
              {estimate.latestFinancial && <div className="mt-3 text-xs text-gray-500">最新财报：{estimate.latestFinancial.fiscalYear}期 · 营收同比 <PcBadge v={estimate.latestFinancial.revenueGrowthYoY} /> · 净利润同比 <PcBadge v={estimate.latestFinancial.netProfitGrowthYoY} /> · ROE {estimate.latestFinancial.roe != null ? `${fmtNum(estimate.latestFinancial.roe)}%` : '—'}</div>}
              {estimate.news?.length > 0 && <div className="mt-3"><div className="text-sm font-medium text-gray-100 mb-1.5">近期相关新闻（仅供参考，不覆盖财务结论）</div>{estimate.news.slice(0, 4).map((n: any, i: number) => <a key={i} href={n.url} target="_blank" rel="noreferrer" className="block text-xs text-gray-400 hover:text-emerald-300 py-1 border-b border-terminal-border/40 last:border-0">{n.title}</a>)}</div>}
            </>
          )}
          <p className="text-[11px] text-amber-400/80 mt-4 border border-amber-500/20 bg-amber-500/5 rounded-sm p-3">{estimate.disclaimer || '统计情景分析不构成投资建议，不保证任何未来价格。'}</p>
        </section>
      )}

      {/* ESTIMATE GROWTH — always at very bottom */}
      <section className="panel p-6 text-center border-emerald-500/40" style={{ boxShadow: '0 0 30px rgba(16,185,129,0.08)' }}>
        <h2 className="text-lg font-semibold text-white">基于历史行情、财务增长、波动率与趋势的统计情景估算</h2>
        <p className="text-sm text-gray-500 mt-1.5">未来 1 / 3 / 6 / 12 个月乐观·中性·悲观区间、置信度与完整方法说明。数据不足时拒绝虚构。</p>
        <button onClick={doEstimate} disabled={estimating} className="btn btn-primary btn-lg mt-5 px-10">
          <Rocket size={19} /> {estimating ? '计算中…' : 'ESTIMATE GROWTH · 估算增长'}
        </button>
      </section>
    </div>
  );
}
