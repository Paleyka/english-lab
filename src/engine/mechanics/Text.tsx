import { Fragment } from 'react';
import { cx } from '../../components/ui';
import type { MechProps } from './common';
import { basicNormalize } from '../../lib/normalize';

function GapField({ q, i, value, set, checked, ok, reveal, disabled }: { q: MechProps['q']; i: number; value: string; set: (v: string) => void; checked: boolean; ok?: boolean; reveal: boolean; disabled: boolean }) {
  const g = q.gaps![i];
  const cls = cx('input py-0.5 px-2 mx-0.5 text-[0.98rem] font-semibold align-baseline', checked && (ok ? 'border-good! bg-good/10 text-good' : 'border-bad! bg-bad/10 text-bad'));
  return (
    <span className="inline-flex items-baseline gap-1">
      <sup className="text-[0.65rem] font-bold text-primary">{i + 1}</sup>
      {g.options ? (
        <select data-testid="text-select" data-gap={i} className={cls} disabled={disabled} value={value} onChange={(e) => set(e.target.value)}>
          <option value="">…</option>
          {g.options
            .slice()
            .sort((a, b) => basicNormalize(a).localeCompare(basicNormalize(b)))
            .map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
        </select>
      ) : (
        <input data-testid="text-input" data-gap={i} className={cls} size={Math.max(8, value.length + 2)} disabled={disabled} value={value} onChange={(e) => set(e.target.value)} autoCapitalize="off" spellCheck={false} />
      )}
      {g.base && <span className="text-primary text-sm">({g.base})</span>}
      {reveal && !ok && <span className="text-good text-sm font-semibold">[{g.answers[0]}]</span>}
    </span>
  );
}

function renderWithGaps(text: string, render: (i: number) => React.ReactNode) {
  const parts = text.split(/(\{\{\d+\}\})/g);
  return parts.map((p, k) => {
    const m = p.match(/^\{\{(\d+)\}\}$/);
    return <Fragment key={k}>{m ? render(Number(m[1])) : p}</Fragment>;
  });
}

export function InteractiveText({ q, value, onChange, checked, result, reveal, disabled }: MechProps<string[]>) {
  const v = value || [];
  const set = (i: number) => (s: string) => {
    const next = v.slice();
    next[i] = s;
    onChange(next);
  };
  const field = (i: number) => <GapField key={i} q={q} i={i} value={v[i] || ''} set={set(i)} checked={checked} ok={result?.parts?.[i]} reveal={reveal} disabled={disabled} />;
  if (q.type === 'dialogue') {
    return (
      <div className="space-y-3">
        {q.title && <h3 className="font-bold text-lg">{q.title}</h3>}
        {(q.lines || []).map((l, k) => (
          <div key={k} className={cx('flex gap-3', k % 2 ? 'flex-row-reverse text-right' : '')}>
            <div className={cx('flex-none w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white', k % 2 ? 'bg-vocab' : 'bg-primary')}>{l.speaker.slice(0, 2)}</div>
            <div className={cx('rounded-[16px] px-4 py-2.5 max-w-[85%] leading-[2.1] text-left', k % 2 ? 'bg-vocab/10' : 'bg-primary/[0.07]')}>
              <div className="text-xs font-bold text-mute">{l.speaker}</div>
              {renderWithGaps(l.text, field)}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {q.title && <h3 className="font-bold text-lg">{q.title}</h3>}
      <div className="text-[1.05rem] leading-[2.3] rounded-[16px] bg-soft/60 p-4 sm:p-5">{renderWithGaps(q.text || '', field)}</div>
      <p className="text-xs text-mute">
        {v.filter(Boolean).length} / {(q.gaps || []).length} gaps completed
      </p>
    </div>
  );
}
