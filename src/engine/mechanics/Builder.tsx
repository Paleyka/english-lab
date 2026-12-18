import { useMemo } from 'react';
import { DndContext, closestCenter, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, horizontalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { RotateCcw } from 'lucide-react';
import { cx } from '../../components/ui';
import { shuffle } from '../../lib/random';
import type { MechProps } from './common';

function SortableToken({ id, label, onTap, state, disabled }: { id: number; label: string; onTap: () => void; state: string; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: id + 1, disabled });
  return (
    <button
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={onTap}
      data-testid="built-token"
      className={cx('focus-ring px-3 py-1.5 rounded-[10px] border-[1.5px] font-semibold bg-card touch-none', state === 'correct' ? 'border-good text-good bg-good/10' : state === 'wrong' ? 'border-bad text-bad bg-bad/10' : 'border-primary/50', isDragging && 'z-10 shadow-lg')}
    >
      {label}
    </button>
  );
}

export function SentenceBuilder({ q, value, onChange, checked, result, reveal, disabled }: MechProps<number[]>) {
  const tokens = q.tokens || [];
  const order = useMemo(() => {
    let s = shuffle(tokens.map((_, i) => i), q.id);
    // never show the solution already in order
    if (s.every((v, i) => v === i) && s.length > 1) s = [...s.slice(1), s[0]];
    return s;
  }, [q.id, tokens]);
  const built = value || [];
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = built.indexOf(Number(e.active.id) - 1);
    const to = built.indexOf(Number(e.over.id) - 1);
    onChange(arrayMove(built, from, to));
  };
  const state = checked ? (result?.correct ? 'correct' : 'wrong') : 'idle';
  return (
    <div className="space-y-5">
      <div className={cx('min-h-16 p-3 rounded-[16px] border-2 border-dashed flex flex-wrap gap-2 items-center', state === 'correct' ? 'border-good' : state === 'wrong' ? 'border-bad' : 'border-line')} data-testid="builder-answer">
        {built.length === 0 && <span className="text-mute text-sm px-2">Tap or drag the words below to build the sentence…</span>}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
          <SortableContext items={built.map((i) => i + 1)} strategy={horizontalListSortingStrategy}>
            {built.map((i) => (
              <SortableToken key={i} id={i} label={tokens[i]} state={state} disabled={disabled} onTap={() => !disabled && onChange(built.filter((x) => x !== i))} />
            ))}
          </SortableContext>
        </DndContext>
        {q.question && <span className="text-xl font-bold text-mute">{q.question}</span>}
      </div>
      <div className="flex flex-wrap gap-2 p-3 rounded-[16px] bg-soft">
        {order.map((i) => {
          const used = built.includes(i);
          return (
            <button key={i} disabled={disabled || used} onClick={() => onChange([...built, i])} data-testid="bank-token" data-idx={i} className={cx('focus-ring px-3 py-1.5 rounded-[10px] border-[1.5px] font-semibold bg-card transition', used ? 'opacity-25 border-dashed border-line' : 'border-line hover:border-primary/60 hover:-translate-y-0.5')}>
              {tokens[i]}
            </button>
          );
        })}
        {built.length > 0 && !disabled && (
          <button onClick={() => onChange([])} className="ml-auto text-mute hover:text-ink text-sm inline-flex items-center gap-1 px-2" aria-label="Reset">
            <RotateCcw size={14} /> Reset
          </button>
        )}
      </div>
      {reveal && !result?.correct && <p className="text-good font-semibold">Answer: {Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer}</p>}
    </div>
  );
}
