import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { index } from '../lib/content';
import { cx } from './ui';

export function TopicPicker({ value, onChange, showVocab = true }: { value: string[]; onChange: (v: string[]) => void; showVocab?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const sel = new Set(value);
  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(sel);
    ids.forEach((i) => (on ? next.add(i) : next.delete(i)));
    onChange(Array.from(next));
  };
  const groups = [
    ...index.grammar.map((c) => ({ id: c.id, title: c.title, kind: 'grammar' as const, topics: c.subtopics.map((s) => ({ id: s.id, title: s.title, level: s.level })) })),
    ...(showVocab ? index.vocabulary.map((g) => ({ id: g.id, title: g.title, kind: 'vocab' as const, topics: g.topics.map((t) => ({ id: t.id, title: t.title, level: t.level })) })) : []),
  ];
  return (
    <div className="space-y-1.5">
      {groups.map((g) => {
        const ids = g.topics.map((t) => t.id);
        const n = ids.filter((i) => sel.has(i)).length;
        return (
          <div key={g.id} className="rounded-[12px] border border-line">
            <div className="flex items-center gap-2 px-3 py-2">
              <input type="checkbox" className="w-4 h-4 accent-[#635bff]" checked={n === ids.length && n > 0} ref={(el) => void (el && (el.indeterminate = n > 0 && n < ids.length))} onChange={(e) => toggle(ids, e.target.checked)} aria-label={`Select all ${g.title}`} />
              <button className="flex-1 flex items-center gap-2 text-left font-semibold text-sm" onClick={() => setOpen(open === g.id ? null : g.id)}>
                <span className={cx('w-1.5 h-4 rounded-full', g.kind === 'grammar' ? 'bg-grammar' : 'bg-vocab')} />
                {g.title}
                <span className="text-xs text-mute font-normal">
                  {n > 0 ? `${n}/` : ''}
                  {ids.length}
                </span>
              </button>
              <button onClick={() => setOpen(open === g.id ? null : g.id)} className="text-mute" aria-label="Expand">
                {open === g.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            </div>
            {open === g.id && (
              <div className="px-3 pb-3 grid sm:grid-cols-2 gap-1">
                {g.topics.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-sm py-1 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-[#635bff]" checked={sel.has(t.id)} onChange={(e) => toggle([t.id], e.target.checked)} />
                    <span className="flex-1">{t.title}</span>
                    <span className="text-[0.7rem] text-mute">{t.level}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
