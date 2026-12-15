import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNews } from '../services/api';
import type { NewsItem } from '../types';
import { fmtTime } from '../utils/format';
import { Loading, ErrBox } from '../components/ui';
import { ExternalLink, RefreshCw } from 'lucide-react';

export default function NewsPage() {
  const [rows, setRows] = useState<NewsItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [keyword, setKeyword] = useState('A股');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const pages = Math.max(1, Math.ceil(total / 20));

  const load = async (p = page, liveFetch = false) => {
    setLoading(true); setErr('');
    try { const d = await getNews({ page: p, pageSize: 20, q: q || undefined, keyword, live: liveFetch ? 1 : undefined }); setRows(d.data || []); setTotal(d.total || 0); }
    catch (e: any) { setErr(e.message); }
    setLoading(false);
  };
  useEffect(() => { setPage(1); load(1, false); }, [keyword]); // eslint-disable-line
  useEffect(() => { load(page, false); }, [page]); // eslint-disable-line

  const topics = ['A股', '新能源', '半导体', '医药', '房地产', '指数', '分红', 'IPO'];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">市场新闻</h1>
          <p className="text-sm text-gray-500 mt-1">来源：东方财富新闻搜索（真实标题与原文链接）· 共 {total.toLocaleString()} 条</p>
        </div>
        <button onClick={() => load(1, true)} className="btn btn-secondary btn-sm"><RefreshCw size={14} /> 刷新最新（实时抓取）</button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') load(1, false); }} placeholder="在新闻中检索标题/摘要…" className="input w-64 input-sm" />
        <button onClick={() => load(1, false)} className="btn btn-primary btn-sm">检索</button>
        <span className="text-gray-600 text-xs mx-1">|</span>
        {topics.map(t => <button key={t} onClick={() => setKeyword(t)} className={`btn btn-sm ${keyword === t ? 'btn-primary' : 'btn-secondary'}`}>{t}</button>)}
      </div>
      {err && <ErrBox msg={err} />}
      {loading ? <Loading text="加载新闻中…" /> : (
        <div className="panel divide-y divide-terminal-border/60">
          {rows.map(n => (
            <article key={n.id} className="p-4 hover:bg-terminal-panelHover transition-colors">
              <a href={n.url} target="_blank" rel="noreferrer" className="block group">
                <h3 className="text-[15px] font-medium text-gray-100 group-hover:text-emerald-300 transition-colors leading-snug">{n.title}</h3>
                {n.summary && <p className="text-sm text-gray-400 mt-1.5 leading-relaxed line-clamp-2">{n.summary}</p>}
              </a>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-gray-500">
                <span>{fmtTime(n.publishedAt)}</span>
                {n.source?.nameCn && <span>· {n.source.nameCn}</span>}
                {n.stockLinks?.map(l => l.stock && <Link key={l.stock.id} to={`/company/${l.stock.symbol}`} className="badge badge-info hover:opacity-80">{l.stock.nameCn} {l.stock.code}</Link>)}
                <a href={n.url} target="_blank" rel="noreferrer" className="ml-auto text-emerald-400 hover:underline inline-flex items-center gap-1">原文 <ExternalLink size={11} /></a>
              </div>
            </article>
          ))}
          {!rows.length && <div className="p-10 text-center text-sm text-gray-500">暂无新闻记录。点击“刷新最新”从东方财富实时抓取，或切换主题后刷新。</div>}
        </div>
      )}
      <div className="flex items-center justify-between">
        <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>上一页</button>
        <span className="text-xs text-gray-500">第 {page} / {pages} 页</span>
        <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>下一页</button>
      </div>
    </div>
  );
}
