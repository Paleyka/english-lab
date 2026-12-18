import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, BookOpenCheck, Languages, Shuffle, Zap, RotateCcw, ClipboardCheck, BarChart3, Bookmark, Presentation, Wand2, Settings, Search, Moon, Sun, Menu, X, FlaskConical, ChevronDown, Plus } from 'lucide-react';
import { useStore, useProfile } from '../store/useStore';
import { cx } from './ui';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/grammar', label: 'Grammar', icon: BookOpenCheck },
  { to: '/vocabulary', label: 'Vocabulary', icon: Languages },
  { to: '/mixed', label: 'Mixed Practice', icon: Shuffle },
  { to: '/quick', label: 'Quick Practice', icon: Zap },
  { to: '/mistakes', label: 'Mistakes Review', icon: RotateCcw },
  { to: '/tests', label: 'Tests', icon: ClipboardCheck },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/saved', label: 'Saved Exercises', icon: Bookmark },
];
const NAV2 = [
  { to: '/teacher', label: 'Teacher Mode', icon: Presentation },
  { to: '/ai', label: 'AI Generator', icon: Wand2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function useTheme() {
  const p = useProfile();
  useEffect(() => {
    const apply = () => {
      const dark = p.settings.theme === 'dark' || (p.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0e1118' : '#f7f8fa');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [p.settings.theme]);
  useEffect(() => {
    document.documentElement.style.setProperty('--scale', String(p.settings.fontScale || 1));
  }, [p.settings.fontScale]);
}

function ProfileSwitcher() {
  const p = useProfile();
  const profiles = useStore((s) => s.profiles);
  const switchProfile = useStore((s) => s.switchProfile);
  const addProfile = useStore((s) => s.addProfile);
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="focus-ring w-full flex items-center gap-3 p-2 rounded-[12px] hover:bg-soft" data-testid="profile-switcher">
        <span className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-vocab text-white text-sm font-bold flex items-center justify-center">{p.name.slice(0, 1).toUpperCase()}</span>
        <span className="flex-1 text-left text-sm font-semibold truncate">{p.name}</span>
        <ChevronDown size={16} className="text-mute" />
      </button>
      {open && (
        <div className="absolute bottom-full mb-2 left-0 right-0 card p-1.5 z-30">
          {Object.values(profiles).map((x) => (
            <button key={x.id} onClick={() => (switchProfile(x.id), setOpen(false))} className={cx('w-full text-left px-3 py-2 rounded-[10px] text-sm hover:bg-soft', x.id === p.id && 'font-bold text-primary')}>
              {x.name}
            </button>
          ))}
          <button
            onClick={() => {
              const name = window.prompt('Name of the new student profile:');
              if (name?.trim()) addProfile(name.trim());
              setOpen(false);
            }}
            className="w-full text-left px-3 py-2 rounded-[10px] text-sm hover:bg-soft text-mute flex items-center gap-2"
          >
            <Plus size={14} /> Add profile
          </button>
        </div>
      )}
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const mistakes = Object.keys(useProfile().mistakes).length;
  const link = (n: (typeof NAV)[number]) => (
    <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate} className={({ isActive }) => cx('focus-ring flex items-center gap-3 px-3 py-2 rounded-[12px] text-[0.92rem] font-semibold transition', isActive ? 'bg-primary/10 text-primary' : 'text-mute hover:text-ink hover:bg-soft')}>
      <n.icon size={18} />
      <span className="flex-1">{n.label}</span>
      {n.to === '/mistakes' && mistakes > 0 && <span className="text-[0.7rem] px-1.5 rounded-full bg-bad/15 text-bad">{mistakes}</span>}
    </NavLink>
  );
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-3 pt-5 pb-6">
        <span className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-primary to-[#8b7bff] text-white flex items-center justify-center shadow-md shadow-primary/30">
          <FlaskConical size={19} />
        </span>
        <div>
          <div className="font-display font-extrabold text-lg leading-none">English Lab</div>
          <div className="text-[0.7rem] text-mute font-semibold mt-0.5">B1 – B2 practice</div>
        </div>
      </div>
      <nav className="space-y-0.5 px-2 flex-1 overflow-y-auto scrollbar-thin">
        {NAV.map(link)}
        <div className="h-px bg-line my-3 mx-2" />
        {NAV2.map(link)}
      </nav>
      <div className="p-2 border-t border-line">
        <ProfileSwitcher />
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  useTheme();
  const [menu, setMenu] = useState(false);
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const loc = useLocation();
  const p = useProfile();
  const setSettings = useStore((s) => s.setSettings);
  const dark = document.documentElement.classList.contains('dark');
  useEffect(() => setMenu(false), [loc.pathname]);
  const inSession = loc.pathname.startsWith('/session') || loc.pathname.startsWith('/print');
  if (inSession) return <>{children}</>;
  return (
    <div className="min-h-screen flex">
      <aside className="hidden lg:block w-64 flex-none border-r border-line bg-card/60 sticky top-0 h-screen no-print">
        <Sidebar />
      </aside>
      {menu && (
        <div className="lg:hidden fixed inset-0 z-50 flex" onClick={() => setMenu(false)}>
          <div className="w-72 bg-card h-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <Sidebar onNavigate={() => setMenu(false)} />
          </div>
          <div className="flex-1 bg-black/30" />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-bg/80 backdrop-blur border-b border-line no-print">
          <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3">
            <button className="lg:hidden focus-ring p-2 -ml-2 rounded-xl hover:bg-soft" onClick={() => setMenu(true)} aria-label="Open menu">
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
            <form
              className="flex-1 max-w-md relative"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) nav(`/search?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topics and words…" className="input w-full pl-9 py-2 text-sm" aria-label="Search" data-testid="search" />
            </form>
            <div className="flex-1" />
            <button onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })} className="focus-ring p-2 rounded-xl hover:bg-soft text-mute hover:text-ink" aria-label="Toggle dark mode" data-testid="theme-toggle">
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <span className="hidden sm:inline text-sm font-semibold text-mute">{p.name}</span>
          </div>
        </header>
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 sm:py-8 pb-24 lg:pb-10">{children}</main>
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-card/95 backdrop-blur border-t border-line grid grid-cols-5 pb-[env(safe-area-inset-bottom)] no-print">
          {[NAV[0], NAV[1], NAV[2], NAV[4], NAV[7]].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 py-2 text-[0.65rem] font-semibold', isActive ? 'text-primary' : 'text-mute')}>
              <n.icon size={20} />
              {n.label.split(' ')[0]}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
