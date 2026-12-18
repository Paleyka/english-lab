import { useMemo, useState } from 'react';
import { DndContext, useDraggable, useDroppable, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { cx } from '../../components/ui';
import { shuffle } from '../../lib/random';
import type { MechProps } from './common';

const PAIR_COLORS = ['#635bff', '#0eaa83', '#f59e42', '#e85d9b', '#2b9fd9', '#8b5cf6', '#14b8a6', '#d97706'];

export function Matching({ q, value, onChange, checked, result, reveal, disabled }: MechProps<Record<number, number>>) {
  const pairs = q.pairs || [];
  const v = value || {};
  const rightOrder = useMemo(() => shuffle(pairs.map((_, i) => i), q.id + 'r'), [q.id, pairs]);
  const [active, setActive] = useState<number | null>(null);
  const colorOfLeft = (l: number) => (v[l] !== undefined ? PAIR_COLORS[l % PAIR_COLORS.length] : undefined);
  const leftOfRight = (r: number) => Object.entries(v).find(([, rr]) => rr === r)?.[0];
  const pickRight = (r: number) => {
    if (disabled || active === null) return;
    const next = { ...v };
    for (const [l, rr] of Object.entries(next)) if (rr === r) delete next[Number(l)];
    next[active] = r;
    onChange(next);
    const nextFree = pairs.findIndex((_, i) => next[i] === undefined);
    setActive(nextFree >= 0 ? nextFree : null);
  };
  const isMeaning = q.type === 'meaning_difference';
  return (
    <div className="space-y-4">
      {isMeaning && <p className="text-lg font-semibold">{q.question}</p>}
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <div className="space-y-2">
          {pairs.map(([l], i) => {
            const col = colorOfLeft(i);
            const ok = checked ? result?.parts?.[i] : undefined;
            return (
              <button key={i} disabled={disabled} onClick={() => setActive(i)} data-testid="match-left" className={cx('focus-ring w-full text-left p-3 rounded-[12px] border-[1.5px] font-medium transition text-[0.95rem]', active === i ? 'border-primary ring-4 ring-primary/15' : 'border-line', checked && (ok ? 'bg-good/10 border-good' : 'bg-bad/10 border-bad'))} style={!checked && col ? { borderColor: col, background: col + '14' } : undefined}>
                <span className="text-xs font-bold text-mute mr-2">{i + 1}</span>
                {l}
              </button>
            );
          })}
        </div>
        <div className="space-y-2">
          {rightOrder.map((r) => {
            const l = leftOfRight(r);
            const col = l !== undefined ? PAIR_COLORS[Number(l) % PAIR_COLORS.length] : undefined;
            return (
              <button key={r} disabled={disabled} onClick={() => pickRight(r)} data-testid="match-right" className={cx('focus-ring w-full text-left p-3 rounded-[12px] border-[1.5px] transition text-[0.95rem]', active !== null && !col ? 'border-dashed border-primary/50 hover:bg-primary/5' : 'border-line')} style={col ? { borderColor: col, background: col + '14' } : undefined}>
                {l !== undefined && <span className="text-xs font-bold mr-2" style={{ color: col }}>{Number(l) + 1}</span>}
                {pairs[r][1]}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-mute">{active === null && Object.keys(v).length === 0 ? 'Choose an item on the left, then its match on the right.' : active !== null ? `Now choose the match for item ${active + 1}.` : ''}</p>
      {reveal && !result?.correct && (
        <div className="text-sm space-y-1 text-good">
          {pairs.map(([a, b], i) => (
            <div key={i}>
              <b>{a}</b> → {b}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SortItem({ id, label, selected, onTap, state, disabled }: { id: string; label: string; selected: boolean; onTap: () => void; state?: boolean; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id, disabled });
  return (
    <button ref={setNodeRef} {...listeners} {...attributes} onClick={onTap} data-testid="sort-item" style={transform ? { transform: `translate3d(${transform.x}px,${transform.y}px,0)`, zIndex: 30 } : undefined} className={cx('focus-ring px-3 py-1.5 rounded-[10px] border-[1.5px] bg-card font-semibold text-sm touch-none transition', selected ? 'border-primary ring-4 ring-primary/15' : 'border-line', state === true && 'border-good bg-good/10 text-good', state === false && 'border-bad bg-bad/10 text-bad', isDragging && 'shadow-lg')}>
      {label}
    </button>
  );
}

function Bucket({ name, children, onTap }: { name: string; children: React.ReactNode; onTap: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'g:' + name });
  return (
    <div ref={setNodeRef} onClick={onTap} data-testid="bucket" className={cx('rounded-[16px] border-2 border-dashed p-3 min-h-28 transition cursor-pointer', isOver ? 'border-primary bg-primary/5' : 'border-line')}>
      <div className="text-xs font-bold uppercase tracking-wide text-mute mb-2">{name}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Sorting({ q, value, onChange, checked, reveal, disabled }: MechProps<Record<string, string>>) {
  const groups = q.groups || {};
  const names = Object.keys(groups);
  const items = useMemo(() => shuffle(Object.values(groups).flat(), q.id), [q.id, groups]);
  const truth = useMemo(() => Object.fromEntries(Object.entries(groups).flatMap(([g, l]) => l.map((i) => [i, g]))), [groups]);
  const v = value || {};
  const [sel, setSel] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }));
  const place = (item: string, g: string | null) => {
    const next = { ...v };
    if (g) next[item] = g;
    else delete next[item];
    onChange(next);
    setSel(null);
  };
  const onEnd = (e: DragEndEvent) => {
    const over = e.over?.id ? String(e.over.id) : '';
    if (over.startsWith('g:')) place(String(e.active.id), over.slice(2));
    else if (over === 'pool') place(String(e.active.id), null);
  };
  const unplaced = items.filter((i) => !v[i]);
  const st = (i: string) => (checked ? v[i] === truth[i] : undefined);
  return (
    <DndContext sensors={sensors} onDragEnd={onEnd}>
      <div className="space-y-4">
        <Pool>
          {unplaced.length === 0 ? <span className="text-sm text-mute">All items placed.</span> : unplaced.map((i) => <SortItem key={i} id={i} label={i} selected={sel === i} disabled={disabled} onTap={() => setSel(sel === i ? null : i)} />)}
        </Pool>
        <div className={cx('grid gap-3', names.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}>
          {names.map((g) => (
            <Bucket key={g} name={g} onTap={() => sel && !disabled && place(sel, g)}>
              {items
                .filter((i) => v[i] === g)
                .map((i) => (
                  <SortItem key={i} id={i} label={i} selected={sel === i} state={st(i)} disabled={disabled} onTap={() => setSel(sel === i ? null : i)} />
                ))}
            </Bucket>
          ))}
        </div>
        <p className="text-xs text-mute">Drag each item into a category, or tap an item and then tap a category.</p>
        {reveal && (
          <div className="text-sm text-good space-y-1">
            {names.map((g) => (
              <div key={g}>
                <b>{g}:</b> {groups[g].join(', ')}
              </div>
            ))}
          </div>
        )}
      </div>
    </DndContext>
  );
}

function Pool({ children }: { children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id: 'pool' });
  return (
    <div ref={setNodeRef} className="flex flex-wrap gap-2 p-3 rounded-[16px] bg-soft min-h-14">
      {children}
    </div>
  );
}
