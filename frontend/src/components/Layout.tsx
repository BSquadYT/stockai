import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Search, Newspaper, Star, LineChart } from 'lucide-react';
const links = [
  { to: '/', label: 'Dashboard', labelCn: '分析中心', icon: LayoutDashboard },
  { to: '/search', label: 'Search', labelCn: '公司百科', icon: Search },
  { to: '/news', label: 'News', labelCn: '新闻', icon: Newspaper },
  { to: '/watchlist', label: 'Watchlist', labelCn: '自选股', icon: Star },
];
export default function Layout() {
  return (
    <div className="min-h-screen bg-terminal-bg flex">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-terminal-border bg-terminal-panel sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-terminal-border">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-sm bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center"><LineChart className="w-4.5 h-4.5 text-emerald-400" size={18} /></span>
            <div>
              <div className="text-base font-semibold tracking-tight text-white leading-none">STOCKAI <span className="text-emerald-400">3.0</span></div>
              <div className="text-[11px] text-gray-500 mt-1">中国股市研究终端</div>
            </div>
          </div>
        </div>
        <nav className="p-3 space-y-1 flex-1">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <l.icon size={17} /> <span>{l.label}</span><span className="ml-auto text-[11px] text-gray-600">{l.labelCn}</span>
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-terminal-border text-[11px] leading-relaxed text-gray-500">
          数据来源: 东方财富 / 新浪财经<br />仅供研究参考，不构成投资建议。
        </div>
      </aside>
      <div className="flex-1 min-w-0">
        <header className="md:hidden sticky top-0 z-30 bg-terminal-panel/95 backdrop-blur border-b border-terminal-border px-4 py-3 flex items-center justify-between">
          <span className="font-semibold text-white">STOCKAI <span className="text-emerald-400">3.0</span></span>
          <nav className="flex gap-1">
            {links.map(l => <NavLink key={l.to} to={l.to} end={l.to === '/'} className={({ isActive }) => `px-2.5 py-1.5 rounded-sm text-xs ${isActive ? 'bg-emerald-500/15 text-emerald-300' : 'text-gray-400'}`}>{l.labelCn}</NavLink>)}
          </nav>
        </header>
        <main className="p-4 md:p-6 max-w-[1500px] mx-auto w-full"><Outlet /></main>
      </div>
    </div>
  );
}
