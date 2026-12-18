import { motion } from 'framer-motion';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'good' | 'bad' | 'outline';
const V: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:brightness-110 shadow-sm shadow-primary/30',
  secondary: 'bg-soft text-ink hover:bg-line',
  ghost: 'text-mute hover:text-ink hover:bg-soft',
  good: 'bg-good text-white hover:brightness-105',
  bad: 'bg-bad text-white hover:brightness-105',
  outline: 'border border-line text-ink hover:bg-soft bg-card',
};

export function Button({ variant = 'primary', size = 'md', className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={cx(
        'focus-ring inline-flex items-center justify-center gap-2 font-semibold transition disabled:opacity-40 disabled:pointer-events-none select-none',
        size === 'sm' ? 'text-sm px-3 py-1.5 rounded-[10px]' : size === 'lg' ? 'text-base px-6 py-3 rounded-[14px]' : 'text-sm px-4 py-2.5 rounded-[12px]',
        V[variant],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  return (
    <div className={cx('card', onClick && 'card-hover cursor-pointer', className)} onClick={onClick}>
      {children}
    </div>
  );
}

const LEVEL_C: Record<string, string> = {
  B1: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  'B1+': 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  B2: 'bg-primary/10 text-primary',
  'B2+': 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  Mixed: 'bg-soft text-mute',
};
export function LevelBadge({ level }: { level: string }) {
  return <span className={cx('chip', LEVEL_C[level] || LEVEL_C.Mixed)}>{level === 'B2+' ? 'B2+ · Challenge' : level}</span>;
}

export function Badge({ children, color = 'mute' }: { children: ReactNode; color?: 'mute' | 'grammar' | 'vocab' | 'tests' | 'good' | 'bad' }) {
  const m = {
    mute: 'bg-soft text-mute',
    grammar: 'bg-grammar/10 text-grammar',
    vocab: 'bg-vocab/10 text-vocab',
    tests: 'bg-tests/15 text-tests',
    good: 'bg-good/10 text-good',
    bad: 'bg-bad/10 text-bad',
  };
  return <span className={cx('chip', m[color])}>{children}</span>;
}

export function ProgressBar({ value, color = '#635bff', className, height = 8 }: { value: number; color?: string; className?: string; height?: number }) {
  return (
    <div className={cx('w-full rounded-full bg-soft overflow-hidden', className)} style={{ height }}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value * 100))}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 7, color = '#635bff', children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--c-soft)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(1, value))) }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-sm font-bold">{children}</div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void; className?: string }) {
  return (
    <div className={cx('inline-flex gap-1 p-1 rounded-[14px] bg-soft overflow-x-auto scrollbar-thin max-w-full', className)} role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cx('focus-ring relative px-3.5 py-1.5 text-sm font-semibold rounded-[10px] whitespace-nowrap transition', value === t.id ? 'text-ink' : 'text-mute hover:text-ink')}>
          {value === t.id && <motion.span layoutId={`tab-${tabs.map((x) => x.id).join('')}`} className="absolute inset-0 bg-card rounded-[10px] shadow-sm" transition={{ type: 'spring', duration: 0.35 }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="inline-flex items-center gap-3 cursor-pointer select-none">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cx('focus-ring relative w-10 h-6 rounded-full transition', checked ? 'bg-primary' : 'bg-line')}>
        <motion.span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow" animate={{ x: checked ? 16 : 0 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
      </button>
      {label && <span className="text-sm">{label}</span>}
    </label>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={String(o.value)} onClick={() => onChange(o.value)} className={cx('focus-ring px-3 py-1.5 rounded-[10px] text-sm font-semibold border transition', value === o.value ? 'bg-primary text-white border-primary' : 'bg-card border-line text-ink hover:border-primary/50')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className={cx('card w-full max-h-[90vh] overflow-auto p-6 rounded-b-none sm:rounded-[18px]', wide ? 'max-w-3xl' : 'max-w-lg')} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h3 className="text-lg font-bold">{title}</h3>
          <button className="focus-ring p-1 rounded-lg text-mute hover:text-ink" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="text-center py-12 px-6">
      {icon && <div className="mx-auto mb-3 w-12 h-12 rounded-2xl bg-soft flex items-center justify-center text-mute">{icon}</div>}
      <div className="font-semibold">{title}</div>
      {text && <p className="text-sm text-mute mt-1 max-w-md mx-auto">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, right, accent }: { title: ReactNode; subtitle?: ReactNode; right?: ReactNode; accent?: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        {accent && <div className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: accent }}>{accent === '#635bff' ? '' : ''}</div>}
        <h1 className="text-2xl sm:text-3xl font-extrabold">{title}</h1>
        {subtitle && <p className="text-mute mt-1.5 max-w-2xl">{subtitle}</p>}
      </div>
      {right && <div className="flex gap-2 flex-wrap">{right}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, color }: { label: string; value: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold text-mute uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-extrabold mt-1 font-display" style={{ color }}>
        {value}
      </div>
      {sub && <div className="text-xs text-mute mt-0.5">{sub}</div>}
    </div>
  );
}
