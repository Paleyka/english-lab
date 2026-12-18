import { useEffect, useRef } from 'react';
import { DndContext, useDraggable, useDroppable, type DragEndEvent, PointerSensor, KeyboardSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import { cx } from '../../components/ui';
import { type MechProps, optionState, STATE_CLS, Rich } from './common';

function splitGap(text: string) {
  const [a, b] = text.split(/_{3,}/);
  return [a ?? '', b ?? ''];
}

/** Options shown directly inside the sentence. */
export function ClickOption({ q, value, onChange, checked, reveal, disabled }: MechProps<string>) {
  const [a, b] = splitGap(q.question);
  return (
    <div className="space-y-4">
      {q.context && <div className="rounded-[14px] bg-soft p-4 text-mute border-l-4 border-primary/60"><span className="font-semibold text-ink">Situation: </span>{q.context}</div>}
      <p className="text-xl sm:text-2xl font-semibold leading-[2.4]">
        <Rich text={a} />
        <span className="inline-flex flex-wrap gap-1.5 mx-1 align-middle p-1 rounded-[12px] bg-soft">
          {(q.options || []).map((o, i) => {
            const st = optionState(o, value, q, checked, reveal);
            return (
              <button key={o} disabled={disabled} onClick={() => onChange(o)} data-testid="option" className={cx('focus-ring px-2.5 py-0.5 rounded-[9px] border-[1.5px] text-[1.05rem] leading-8 transition', STATE_CLS[st])} title={`Press ${i + 1}`}>
                {o}
              </button>
            );
          })}
        </span>
        <Rich text={b} />
      </p>
    </div>
  );
}

export function GapInput({ value, onChange, checked, correct, disabled, onSubmit, placeholder, wide, testId }: { value: string; onChange: (v: string) => void; checked: boolean; correct?: boolean; disabled: boolean; onSubmit?: () => void; placeholder?: string; wide?: boolean; testId?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <input
      ref={ref}
      data-testid={testId || 'gap-input'}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onSubmit?.();
        }
      }}
      autoCapitalize="off"
      autoCorrect="off"
      spellCheck={false}
      placeholder={placeholder}
      size={Math.max(wide ? 22 : 8, value.length + 2)}
      className={cx('input mx-1 text-[1.05rem] font-semibold text-center py-1 align-baseline', checked && (correct ? 'border-good! bg-good/10 text-good' : 'border-bad! bg-bad/10 text-bad'))}
    />
  );
}

export function FillGap({ q, value, onChange, checked, result, disabled, onSubmit, reveal }: MechProps<string>) {
  const [a, b] = splitGap(q.question);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [q.id]);
  const ans = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer;
  return (
    <div className="space-y-4" ref={ref}>
      <p className="text-xl sm:text-2xl font-semibold leading-[2.2]">
        <Rich text={a} />
        <GapInput value={value || ''} onChange={onChange} checked={checked} correct={result?.correct} disabled={disabled} onSubmit={onSubmit} />
        {q.base && <span className="text-primary font-semibold">({q.base})</span>}
        <Rich text={b} />
      </p>
      {reveal && !result?.correct && <p className="text-good font-semibold">Answer: {ans}{q.acceptable?.length ? <span className="text-mute font-normal"> (also: {q.acceptable.join(', ')})</span> : null}</p>}
    </div>
  );
}

function DragChip({ id, label, used, disabled, onTap }: { id: string; label: string; used: boolean; disabled: boolean; onTap: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id, disabled: disabled || used });
  return (
    <button
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onTap}
      data-testid="chip"
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20 } : undefined}
      className={cx('focus-ring px-3.5 py-2 rounded-[12px] border-[1.5px] bg-card font-semibold shadow-sm transition touch-none', used ? 'opacity-30 border-dashed border-line' : 'border-line hover:border-primary/60', isDragging && 'shadow-lg ring-4 ring-primary/20 cursor-grabbing')}
    >
      {label}
    </button>
  );
}

function DropGap({ value, state, onClear }: { value?: string; state: string; onClear: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'gap' });
  return (
    <span
      ref={setNodeRef}
      onClick={onClear}
      data-testid="drop-gap"
      className={cx('inline-flex items-center justify-center min-w-28 min-h-10 mx-1 px-3 rounded-[12px] border-2 border-dashed align-middle transition cursor-pointer', isOver ? 'border-primary bg-primary/10' : value ? STATE_CLS[state as keyof typeof STATE_CLS] + ' border-solid' : 'border-primary/40')}
    >
      {value || <span className="text-mute text-sm">drop here</span>}
    </span>
  );
}

export function DragDrop({ q, value, onChange, checked, reveal, disabled }: MechProps<string>) {
  const [a, b] = splitGap(q.question);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }), useSensor(KeyboardSensor));
  const onEnd = (e: DragEndEvent) => {
    if (e.over?.id === 'gap') onChange(String(e.active.id).slice(4));
  };
  const st = value ? optionState(value, value, q, checked, false) : 'idle';
  const ans = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer;
  return (
    <DndContext sensors={sensors} onDragEnd={onEnd}>
      <div className="space-y-6">
        <p className="text-xl sm:text-2xl font-semibold leading-[2.4]">
          <Rich text={a} />
          <DropGap value={value} state={st} onClear={() => !disabled && onChange('')} />
          <Rich text={b} />
        </p>
        <div className="flex flex-wrap gap-2.5 p-4 rounded-[16px] bg-soft">
          {(q.options || []).map((o) => (
            <DragChip key={o} id={`opt:${o}`} label={o} used={value === o} disabled={disabled} onTap={() => !disabled && onChange(o)} />
          ))}
        </div>
        {reveal && value !== ans && <p className="text-good font-semibold">Answer: {ans}</p>}
      </div>
    </DndContext>
  );
}

export function Transformation({ q, value, onChange, checked, result, disabled, onSubmit, reveal }: MechProps<string>) {
  const [a, b] = splitGap(q.frame || q.question);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('input')?.focus({ preventScroll: true });
  }, [q.id]);
  return (
    <div className="space-y-5" ref={ref}>
      <div className="rounded-[14px] bg-soft p-4">
        <div className="text-xs font-bold uppercase text-mute mb-1">Original</div>
        <p className="text-lg font-medium">{q.original}</p>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase text-mute">Use</span>
        <span className="px-3 py-1 rounded-lg bg-primary text-white font-extrabold tracking-widest text-sm">{q.keyword}</span>
      </div>
      <p className="text-xl font-semibold leading-[2.2]">
        <Rich text={a} />
        <GapInput value={value || ''} onChange={onChange} checked={checked} correct={result?.correct} disabled={disabled} onSubmit={onSubmit} wide placeholder="2–5 words" />
        <Rich text={b} />
      </p>
      {reveal && !result?.correct && (
        <p className="text-good font-semibold">
          Model answer: {Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer}
          {q.acceptable?.length ? <span className="text-mute font-normal"> · also accepted: {q.acceptable.join(' · ')}</span> : null}
        </p>
      )}
    </div>
  );
}
