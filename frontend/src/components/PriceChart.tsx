import { useMemo } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler } from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { Bar as BarT } from '../types';
import { fmtNum } from '../utils/format';
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Legend, Filler);
export default function PriceChart({ bars, height = 340 }: { bars: BarT[]; height?: number }) {
  const data = useMemo(() => ({
    labels: bars.map(b => b.date),
    datasets: [
      { type: 'line' as const, label: '收盘价', data: bars.map(b => b.close), borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,0.08)', fill: true, pointRadius: 0, pointHitRadius: 6, tension: 0.15, borderWidth: 1.8, yAxisID: 'y' },
      { type: 'line' as const, label: 'MA20', data: bars.map(b => b.ma20 ?? null), borderColor: '#F59E0B', pointRadius: 0, borderWidth: 1, yAxisID: 'y' },
      { type: 'line' as const, label: 'MA50', data: bars.map(b => b.ma50 ?? null), borderColor: '#3B82F6', pointRadius: 0, borderWidth: 1, yAxisID: 'y' },
      { type: 'bar' as const, label: '成交量', data: bars.map(b => b.volume), backgroundColor: 'rgba(107,114,128,0.35)', yAxisID: 'y1' },
    ],
  }), [bars]);
  const options: any = {
    responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: '#9CA3AF', boxWidth: 12, font: { size: 11 } } },
      tooltip: {
        backgroundColor: '#0A1018', borderColor: '#1A2633', borderWidth: 1, titleColor: '#fff', bodyColor: '#D1D5DB', padding: 10,
        callbacks: {
          title: (items: any[]) => items[0]?.label || '',
          label: (ctx: any) => {
            const b = bars[ctx.dataIndex]; if (!b) return '';
            if (ctx.dataset.label === '收盘价') return [`开 ${fmtNum(b.open)}  高 ${fmtNum(b.high)}  低 ${fmtNum(b.low)}`, `收 ${fmtNum(b.close)}  涨跌 ${b.changePct != null ? (b.changePct > 0 ? '+' : '') + b.changePct.toFixed(2) + '%' : '—'}`];
            if (ctx.dataset.label === '成交量') return `成交量 ${fmtNum(b.volume, 0)}`;
            return `${ctx.dataset.label}: ${ctx.parsed.y != null ? fmtNum(ctx.parsed.y) : '—'}`;
          },
        },
      },
    },
    scales: {
      x: { ticks: { color: '#6B7280', maxTicksLimit: 8, font: { size: 10 } }, grid: { color: 'rgba(26,38,51,0.5)' } },
      y: { position: 'left', ticks: { color: '#9CA3AF', font: { size: 10 } }, grid: { color: 'rgba(26,38,51,0.6)' }, title: { display: true, text: '价格', color: '#6B7280', font: { size: 10 } } },
      y1: { position: 'right', ticks: { color: '#4B5563', font: { size: 9 }, maxTicksLimit: 4 }, grid: { drawOnChartArea: false } },
    },
  };
  if (!bars.length) return <div className="h-[340px] flex items-center justify-center text-sm text-gray-500 panel">暂无历史价格数据（数据库与实时源均未返回行情）。</div>;
  return <div style={{ height }} className="w-full"><Line data={data as any} options={options} /></div>;
}
