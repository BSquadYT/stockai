import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getWatchlist, searchStocks } from '../services/api';
import type { Stock } from '../types';
import { fmtNum, fmtMoneyCNY } from '../utils/format';
import { PcBadge, Loading } from '../components/ui';
import { useWatchlist } from '../store/watchlist';
import { Star, X, Search as SearchIcon } from 'lucide-react';

export default function WatchlistPage() {
  const [items, setItems] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [suggest, setSuggest] = useState<Stock[]>([]);
  const wl = useWatchlist();
  const nav = useNavigate();

  const load = async () => { setLoading(true); try { const d = await getWatchlist(); setItems((d.items || []).map((i: any) => i.stock)); wl.setAll((d.items || []).map((i: any) => i.stock.symbol)); } catch { /* fall back to local symbols */ } setLoading(false); };
  useEffect(() => { load(); }, []); // eslint-disable-line
  useEffect(() => {
    if (!q.trim()) { setSuggest([]); return; }
    const t = setTimeout(async () => { try { const d = await searchStocks(q.trim(), 1, 8); setSuggest(d.data || []); } catch { setSuggest([]); } }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const displayed = items.length ? items : [];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-white flex items-center gap-2"><Star className="text-emerald-400" fill="currentColor" size={22} /> 自选股 Watchlist</h1>
        <p className="text-sm text-gray-500 mt-1">持久化保存于后端数据库（本地亦有备份）。共 {displayed.length} 只。</p>
      </div>
      <div className="relative max-w-xl">
        <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="搜索并添加股票（名称/代码）…" className="input pl-9" />
        {suggest.length > 0 && (
          <div className="dropdown w-full">
            {suggest.map(s => (
              <button key={s.id} className="dropdown-item flex justify-between" onClick={async () => { await wl.toggle(s.symbol, s.id); setQ(''); setSuggest([]); load(); }}>
                <span>{s.nameCn} <span className="text-gray-500 font-mono text-xs">{s.symbol}</span></span><span className="text-emerald-400 text-xs">+ 加入</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {loading ? <Loading /> : (
        <div className="panel">
          <div className="table-container border-0 rounded-none">
            <table className="table">
              <thead><tr><th>公司</th><th>代码</th><th>行业</th><th>最新价</th><th>涨跌幅</th><th>市值</th><th>PE</th><th>操作</th></tr></thead>
              <tbody>
                {displayed.map(s => (
                  <tr key={s.id} className="cursor-pointer" onClick={() => nav(`/company/${s.symbol}`)}>
                    <td className="text-gray-50 font-medium">{s.nameCn}</td>
                    <td className="font-mono text-emerald-300">{s.symbol}</td>
                    <td className="text-xs text-gray-400">{s.industry || '—'}</td>
                    <td className="font-mono">{fmtNum(s.latestPrice)}</td>
                    <td><PcBadge v={s.latestChangePct} /></td>
                    <td className="font-mono text-xs">{fmtMoneyCNY(s.marketCap)}</td>
                    <td className="font-mono text-xs">{fmtNum(s.peRatio)}</td>
                    <td><button onClick={async e => { e.stopPropagation(); await wl.toggle(s.symbol, s.id); load(); }} className="btn btn-danger btn-sm"><X size={13} /> 移除</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!displayed.length && (
            <div className="p-10 text-center text-sm text-gray-500">
              暂无自选股。使用上方搜索添加，或在
              <Link to="/search" className="text-emerald-400 hover:underline mx-1">公司百科</Link>
              中打开公司后点击“加入自选”。
            </div>
          )}
        </div>
      )}
    </div>
  );
}
