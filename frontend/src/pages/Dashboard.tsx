import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getIndexes, getTopOpportunities, getRankings, getIndustryPerf, getSyncStatus } from '../services/api';
import type { MarketIndex, TopOpportunity, Stock } from '../types';
import { fmtNum, fmtPct, fmtTime, pctClass } from '../utils/format';
import { Loading, ErrBox, ScoreBar, PcBadge } from '../components/ui';
import { TrendingUp, Database, RefreshCw, BrainCircuit } from 'lucide-react';

export default function Dashboard() {
  const [indexes, setIndexes] = useState<MarketIndex[]>([]);
  const [top, setTop] = useState<TopOpportunity[]>([]);
  const [rankType, setRankType] = useState('gainers');
  const [ranks, setRanks] = useState<Stock[]>([]);
  const [industries, setIndustries] = useState<any[]>([]);
  const [status, setStatus] = useState<any>(null);
  const [exchange, setExchange] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [ix, tp, ind, st] = await Promise.all([getIndexes(), getTopOpportunities(10), getIndustryPerf(), getSyncStatus()]);
        setIndexes(ix); setTop(tp.data || []); setIndustries(ind); setStatus(st);
      } catch (e: any) { setErr(e.message); }
      setLoading(false);
    })();
  }, []);
  useEffect(() => { getRankings(rankType).then(setRanks).catch(() => setRanks([])); }, [rankType]);
  useEffect(() => { if (!exchange) { getTopOpportunities(10).then(d => setTop(d.data || [])); } else { getTopOpportunities(10, exchange).then(d => setTop(d.data || [])); } }, [exchange]);

  if (loading) return <Loading text="正在加载市场数据…" />;
  if (err) return <ErrBox msg={err} />;

  const rankTabs = [['gainers', '涨幅榜'], ['losers', '跌幅榜'], ['active', '成交额'], ['growth', '营收增长'], ['profit', '利润增长'], ['undervalued', '低PE']] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">AI 市场分析中心</h1>
          <p className="text-sm text-gray-500 mt-1">量化计算 × 财务数据 × 新闻情绪 — 对全库 <span className="text-emerald-400 font-mono">{status?.totalStocks?.toLocaleString() || '—'}</span> 只股票进行多因子评分筛选</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500"><Database size={14} className="text-emerald-500" /> 数据库更新时间: {status?.recentLogs?.[0]?.completedAt ? fmtTime(status.recentLogs[0].completedAt) : '—'}</div>
      </div>

      {/* Market overview */}
      <section className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {indexes.map(ix => (
          <div key={ix.code} className="panel p-3 panel-hover">
            <div className="text-xs text-gray-400">{ix.nameCn}{ix.lastValue == null && <span className="ml-1 text-amber-400">暂无数据</span>}</div>
            <div className="font-mono text-lg text-white mt-1">{fmtNum(ix.lastValue)}</div>
            <div className={`font-mono text-xs mt-0.5 ${pctClass(ix.changePct)}`}>{fmtPct(ix.changePct)}{ix.change != null ? ` (${ix.change > 0 ? '+' : ''}${fmtNum(ix.change)})` : ''}</div>
            <div className="text-[10px] text-gray-600 mt-1">{fmtTime(ix.timestamp)}</div>
          </div>
        ))}
        {!indexes.length && <div className="panel p-4 text-sm text-gray-500 col-span-full">暂无指数数据，请先同步。</div>}
      </section>

      <div className="grid xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 space-y-5">
          {/* Top opportunities */}
          <section className="panel p-5">
            <div className="card-header">
              <div>
                <h2 className="card-title flex items-center gap-2"><BrainCircuit className="text-emerald-400" size={20} /> TOP STOCK OPPORTUNITIES</h2>
                <p className="card-subtitle mt-0.5">AI 市场分析 · 按量化综合评分排序（非单纯涨幅）</p>
              </div>
              <select value={exchange} onChange={e => setExchange(e.target.value)} className="input input-sm w-36">
                <option value="">全部交易所</option><option value="SSE">上交所 SSE</option><option value="SZSE">深交所 SZSE</option><option value="BSE">北交所 BSE</option>
              </select>
            </div>
            <div className="space-y-3">
              {top.map((t, i) => (
                <Link key={t.stock.id} to={`/company/${t.stock.symbol}`} className="block border border-terminal-border rounded-md p-4 hover:border-emerald-500/40 hover:bg-terminal-panelHover transition-all">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-emerald-400 font-mono text-sm">#{i + 1}</span>
                        <span className="font-semibold text-white">{t.stock.nameCn}</span>
                        <span className="text-xs text-gray-500 font-mono">{t.stock.symbol}</span>
                        {t.stock.industry && <span className="badge badge-neutral">{t.stock.industry}</span>}
                        <span className="text-[11px] text-gray-600">{t.stock.market?.nameCn}</span>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-sm">
                        <span className="font-mono text-white">{fmtNum(t.stock.latestPrice)}</span>
                        <PcBadge v={t.stock.latestChangePct} />
                        <span className="text-xs text-gray-500">营收增长 {fmtPct(t.revenueGrowthYoY)} · 利润增长 {fmtPct(t.profitGrowthYoY)}</span>
                      </div>
                      {t.factors?.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{t.factors.map((f, j) => <span key={j} className="badge badge-positive">{f}</span>)}</div>}
                      {t.risks?.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{t.risks.slice(0, 2).map((f, j) => <span key={j} className="badge badge-warning">{f}</span>)}</div>}
                    </div>
                    <div className="text-right shrink-0 w-28">
                      <div className="text-2xl font-mono font-semibold text-emerald-400">{fmtNum(t.overallScore, 1)}</div>
                      <div className="text-[11px] text-gray-500">综合评分 · 置信度 {fmtNum(t.confidence, 0)}%</div>
                    </div>
                  </div>
                </Link>
              ))}
              {!top.length && <div className="text-sm text-gray-500 py-6 text-center">暂无候选结果：需要为股票同步财务报表与历史行情后计算评分（在公司页点击同步）。</div>}
            </div>
            <p className="text-[11px] text-gray-600 mt-4 leading-relaxed">方法说明: 综合评分 = 成长性(28%) + 财务健康(24%) + 动量(20%) + 估值(16%) 的加权平均（缺失项自动重归一化并降低置信度）。新闻情绪仅作辅助，绝不覆盖与财务数据矛盾的结论。评分基于历史数据，不保证未来表现。</p>
          </section>

          {/* Industry movement */}
          <section className="panel p-5">
            <h2 className="card-title mb-3">行业涨跌与财务表现</h2>
            <div className="table-container max-h-80 overflow-y-auto">
              <table className="table">
                <thead><tr><th>行业</th><th>公司数</th><th>平均涨跌</th><th>平均营收增长</th><th>平均利润增长</th></tr></thead>
                <tbody>{industries.slice(0, 15).map((r: any, i: number) => (
                  <tr key={i}><td className="text-gray-100">{r.industry}</td><td className="font-mono">{r.count}</td><td><PcBadge v={r.avgChangePct} /></td><td><PcBadge v={r.avgRevGrowth} /></td><td><PcBadge v={r.avgProfitGrowth} /></td></tr>
                ))}</tbody>
              </table>
            </div>
            {!industries.length && <p className="text-sm text-gray-500">行业数据填充中（东方财富F10公司资料同步后显示）。</p>}
          </section>
        </div>

        <div className="space-y-5">
          {/* Rankings */}
          <section className="panel p-5">
            <h2 className="card-title flex items-center gap-2"><TrendingUp size={18} className="text-emerald-400" /> 市场排行</h2>
            <div className="flex flex-wrap gap-1.5 mt-3 mb-3">
              {rankTabs.map(([k, label]) => <button key={k} onClick={() => setRankType(k)} className={`btn btn-sm ${rankType === k ? 'btn-primary' : 'btn-secondary'}`}>{label}</button>)}
            </div>
            <div className="space-y-1">
              {ranks.map((s, i) => (
                <Link key={s.id} to={`/company/${s.symbol}`} className="flex items-center justify-between py-2 px-2 rounded-sm hover:bg-terminal-panelHover border-b border-terminal-border/40 last:border-0">
                  <div className="min-w-0"><span className="text-gray-600 font-mono text-xs mr-2">{i + 1}</span><span className="text-sm text-gray-100 truncate">{s.nameCn}</span> <span className="text-xs text-gray-500 font-mono">{s.code}</span></div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm text-white">{fmtNum(s.latestPrice)}</div>
                    <PcBadge v={rankType === 'growth' ? s.revenueGrowthYoY : rankType === 'profit' ? s.profitGrowthYoY : rankType === 'undervalued' ? -(s.peRatio || 0) : s.latestChangePct} />
                  </div>
                </Link>
              ))}
              {!ranks.length && <p className="text-sm text-gray-500 py-4">暂无排行数据。</p>}
            </div>
            {rankType === 'undervalued' && <p className="text-[11px] text-gray-600 mt-2">低PE榜（仅PE&gt;0），数值越小越靠前；显示为 −PE。</p>}
          </section>

          {/* DB status */}
          <section className="panel p-5">
            <h2 className="card-title flex items-center gap-2"><RefreshCw size={17} className="text-emerald-400" /> 数据库状态</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-400">股票总数</span><span className="font-mono text-white">{status?.totalStocks?.toLocaleString() || '—'}</span></div>
              {status && Object.entries(status.perExchange || {}).map(([k, v]: any) => <div key={k} className="flex justify-between"><span className="text-gray-500 pl-3">{k}</span><span className="font-mono text-gray-300">{Number(v).toLocaleString()}</span></div>)}
              <div className="flex justify-between"><span className="text-gray-400">历史行情条数</span><span className="font-mono text-white">{status?.dailyQuotes?.toLocaleString() || '—'}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">财务报表条数</span><span className="font-mono text-white">{status?.financials?.toLocaleString() || '—'}</span></div>
              <div className="flex justify-between"><span className="text-gray-400">新闻条数</span><span className="font-mono text-white">{status?.news?.toLocaleString() || '—'}</span></div>
            </div>
            <div className="mt-4 pt-3 border-t border-terminal-border">
              <div className="text-xs text-gray-500 mb-2">评分构成示例（#{top[0]?.stock.nameCn || '—'}）</div>
              {top[0] ? <div className="space-y-2.5">
                <ScoreBar label="成长性 Growth" value={top[0].growthScore} />
                <ScoreBar label="财务健康 Health" value={top[0].financialHealthScore} />
                <ScoreBar label="动量 Momentum" value={top[0].momentumScore} />
                <ScoreBar label="估值 Valuation" value={top[0].valuationScore} />
              </div> : <p className="text-xs text-gray-600">同步财务与行情数据后生成。</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
