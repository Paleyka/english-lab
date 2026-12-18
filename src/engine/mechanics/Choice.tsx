import { Check, X } from 'lucide-react';
import { cx } from '../../components/ui';
import { type MechProps, optionState, STATE_CLS, Rich } from './common';

function Sentence({ text }: { text: string }) {
  const parts = text.split(/_{3,}/);
  if (parts.length === 1) return <Rich text={text} />;
  return (
    <>
      <Rich text={parts[0]} />
      <span className="inline-block min-w-16 border-b-2 border-dashed border-primary/60 mx-1 align-baseline">&nbsp;</span>
      <Rich text={parts[1]} />
    </>
  );
}

export function QuestionText({ q }: { q: MechProps['q'] }) {
  return (
    <div className="space-y-3">
      {q.context && (
        <div className="rounded-[14px] bg-soft p-4 text-[0.95rem] text-mute border-l-4 border-primary/60">
          <span className="font-semibold text-ink">Situation: </span>
          {q.context}
        </div>
      )}
      {q.type === 'odd_one_out' || q.type === 'multi_select' ? (
        <p className="text-xl sm:text-2xl font-semibold leading-relaxed">{q.question}</p>
      ) : (
        <p className="text-xl sm:text-2xl font-semibold leading-relaxed">
          <Sentence text={q.question} />
        </p>
      )}
    </div>
  );
}

/** multiple_choice, odd_one_out, context_detective, correct_incorrect */
export function SingleChoice({ q, value, onChange, checked, reveal, disabled }: MechProps<string>) {
  const opts = q.options || [];
  const binary = q.type === 'correct_incorrect';
  return (
    <div className="space-y-5">
      <QuestionText q={q} />
      <div className={cx('grid gap-2.5', binary ? 'grid-cols-2' : opts.some((o) => o.length > 28) ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
        {opts.map((o, i) => {
          const st = optionState(o, value, q, checked, reveal);
          return (
            <button key={o} disabled={disabled} onClick={() => onChange(o)} className={cx('focus-ring group flex items-center gap-3 text-left p-3.5 sm:p-4 rounded-[14px] border-[1.5px] transition font-medium', STATE_CLS[st])} data-testid="option">
              <span className={cx('flex-none w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center', st === 'idle' ? 'bg-soft text-mute' : st === 'selected' ? 'bg-primary text-white' : st === 'wrong' ? 'bg-bad text-white' : 'bg-good text-white')}>
                {st === 'correct' || st === 'answer' ? <Check size={15} /> : st === 'wrong' ? <X size={15} /> : i + 1}
              </span>
              <span className="text-[1.02rem]">{o}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function MultiSelect({ q, value, onChange, checked, reveal, disabled }: MechProps<string[]>) {
  const sel = value || [];
  const correct = q.correctAnswer as string[];
  return (
    <div className="space-y-5">
      <QuestionText q={q} />
      <div className="grid gap-2.5">
        {(q.options || []).map((o, i) => {
          const on = sel.includes(o);
          const isC = correct.includes(o);
          const st = checked ? (on ? (isC ? 'correct' : 'wrong') : reveal && isC ? 'answer' : 'idle') : on ? 'selected' : 'idle';
          return (
            <button key={o} disabled={disabled} onClick={() => onChange(on ? sel.filter((x) => x !== o) : [...sel, o])} className={cx('focus-ring flex items-center gap-3 text-left p-3.5 rounded-[14px] border-[1.5px] transition font-medium', STATE_CLS[st])} data-testid="option">
              <span className={cx('flex-none w-6 h-6 rounded-md border-2 flex items-center justify-center', on ? 'bg-primary border-primary text-white' : 'border-line')}>{on && <Check size={14} />}</span>
              <span className="text-mute text-xs font-bold w-4">{i + 1}</span>
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-mute">Select every correct option. Several answers may be right.</p>
    </div>
  );
}
