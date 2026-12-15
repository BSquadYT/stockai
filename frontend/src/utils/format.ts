export const fmtNum = (v?: number | null, digits = 2) => v == null || isNaN(v as number) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
export const fmtPct = (v?: number | null) => v == null || isNaN(v as number) ? '—' : `${v > 0 ? '+' : ''}${Number(v).toFixed(2)}%`;
export const fmtMoneyCNY = (v?: number | null) => { if (v == null) return '—'; const a = Math.abs(v); if (a >= 1e12) return `${(v / 1e12).toFixed(2)}万亿`; if (a >= 1e8) return `${(v / 1e8).toFixed(2)}亿`; if (a >= 1e4) return `${(v / 1e4).toFixed(1)}万`; return fmtNum(v, 0); };
export const fmtTime = (s?: string | null) => s ? new Date(s).toLocaleString('zh-CN', { hour12: false }) : '—';
export const pctClass = (v?: number | null) => v == null ? 'text-gray-400' : v > 0 ? 'text-emerald-400' : v < 0 ? 'text-red-400' : 'text-gray-400';
export const scoreColor = (s?: number | null) => s == null ? 'bg-gray-600' : s >= 70 ? 'bg-emerald-500' : s >= 50 ? 'bg-emerald-700' : s >= 35 ? 'bg-amber-500' : 'bg-red-500';
