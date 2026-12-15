import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { searchStocks, listStocks } from '../services/api';
import type { Stock } from '../types';
import { fmtNum, fmtMoneyCNY } from '../utils/format';
import { PcBadge } from '../components/ui';
import { Search as SearchIcon } from 'lucide-react';

export default function SearchPage() {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Stock[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const nav = useNavigate();
  const pages = Math.max(1, Math.ceil(total / 20));

  const load = useCallback(async (query: string, p: number) => {
    setLoading(true); setErr('');
    try { const d = query.trim() ? await searchStocks(query.trim(), p, 20) : await listStocks({ page: p, pageSize: 20 }); setRows(d.data || []); setTotal(d.total || 0); }
    catch (e: any) { setErr(e.message); setRows([]); }
    setLoading(false);
  }, []);

  useEffect(() => { const t = setTimeout(() => { setPage(1); load(q, 1); }, 350); return () => clearTimeout(t); }, [q, load]);
  useEffect(() => { load(q, page); }, [page]); // eslint-disable-line

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-white">公司百科搜索</h1>
        <p className="text-sm text-gray-500 mt-1">搜索全库股票：支持中文名称、英文名称、股票代码、模糊匹配。点击任意公司进入维基式研究页。</p>
      </div>
      <div className="relative max-w-2xl">
        <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="输入公司名称 / 股票代码，如 紫金矿业、601899、SH601899…" className="input pl-10 py-3 text-base" autoFocus />
      </div>
      {err && <div className="panel p-4 text-sm text-red-300">搜索失败: {err}</div>}
      <div className="panel">
        <div className="px-4 py-3 border-b border-terminal-border flex justify-between items-center">
          <span className="text-sm text-gray-400">{loading ? '搜索中…' : `找到 ${total.toLocaleString()} 家公司`}</span>
          <span className="text-xs text-gray-600">第 {page} / {pages} 页</span>
        </div>
        <div className="table-container border-0 rounded-none">
          <table className="table">
            <thead><tr><th>公司</th><th>代码</th><th>交易所/板块</th><th>行业</th><th>最新价</th><th>涨跌幅</th><th>市值</th><th>PE</th></tr></thead>
            <tbody>
              {rows.map(s => (
                <tr key={s.id} className="cursor-pointer" onClick={() => nav(`/company/${s.symbol}`)}>
                  <td><span className="text-gray-50 font-medium">{s.nameCn}</span>{s.nameEn && <span className="block text-[11px] text-gray-500 truncate max-w-[220px]">{s.nameEn}</span>}</td>
                  <td className="font-mono text-emerald-300">{s.code}<span className="block text-[10px] text-gray-600">{s.symbol}</span></td>
                  <td className="text-xs text-gray-400">{s.exchange?.nameCn}<span className="block">{s.market?.nameCn}</span></td>
                  <td className="text-xs text-gray-400">{s.industry || '—'}</td>
                  <td className="font-mono">{fmtNum(s.latestPrice)}</td>
                  <td><PcBadge v={s.latestChangePct} /></td>
                  <td className="font-mono text-xs">{fmtMoneyCNY(s.marketCap)}</td>
                  <td className="font-mono text-xs">{fmtNum(s.peRatio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && !rows.length && <div className="p-8 text-center text-sm text-gray-500">未找到匹配公司。试试股票代码或名称关键词。</div>}
        <div className="px-4 py-3 border-t border-terminal-border flex items-center justify-between">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>上一页</button>
          <div className="flex gap-1">{Array.from({ length: Math.min(5, pages) }, (_, i) => { const p = Math.min(pages, Math.max(1, page - 2) + i); return <button key={p} onClick={() => setPage(p)} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-secondary'}`}>{p}</button>; })}</div>
          <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>下一页</button>
        </div>
      </div>
      <p className="text-[11px] text-gray-600">提示: 在地址中也可直接访问 <span className="font-mono text-gray-400">/company/SH601899</span> 等路径（代码 / SH·SZ·BJ代码 / 内部ID 均可）。</p>
      <Link to="/company/SH601899" className="hidden">紫金矿业占位链接</Link>
    </div>
  );
}
