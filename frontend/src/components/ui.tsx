import { scoreColor, fmtNum } from '../utils/format';
export function ScoreBar({ label, value, formula }: { label: string; value?: number | null; formula?: string }) {
  const v = value == null || isNaN(value) ? null : Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex justify-between text-xs mb-1"><span className="text-gray-400">{label}</span><span className="font-mono text-gray-200">{v == null ? '—' : fmtNum(v, 1)}</span></div>
      <div className="progress-bar"><div className={`progress-fill ${scoreColor(v)}`} style={{ width: `${v ?? 0}%` }} /></div>
      {formula && <div className="text-[10px] text-gray-600 mt-1 font-mono break-all">{formula}</div>}
    </div>
  );
}
export function Loading({ text = '加载中…' }: { text?: string }) { return <div className="panel p-10 text-center text-sm text-gray-400">{text}</div>; }
export function ErrBox({ msg }: { msg: string }) { return <div className="panel p-6 text-sm text-red-300 border-red-500/30">加载失败: {msg}<div className="text-gray-500 mt-1 text-xs">请确认后端服务运行于 :4000，然后刷新重试。</div></div>; }
export function PcBadge({ v }: { v?: number | null }) {
  if (v == null) return <span className="text-gray-500">—</span>;
  return <span className={v > 0 ? 'text-emerald-400 font-mono' : v < 0 ? 'text-red-400 font-mono' : 'text-gray-400 font-mono'}>{v > 0 ? '+' : ''}{v.toFixed(2)}%</span>;
}
