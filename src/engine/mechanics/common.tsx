import type { GradeResult, Question } from '../../types';

export interface MechProps<R = unknown> {
  q: Question;
  value: R | undefined;
  onChange: (v: R) => void;
  /** answer has been checked (show colours) */
  checked: boolean;
  result?: GradeResult;
  /** reveal correct answer */
  reveal: boolean;
  disabled: boolean;
  /** submit (Enter) */
  onSubmit?: () => void;
}

/** Render text with **bold** segments. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <mark key={i} className="bg-primary/15 text-primary rounded px-1 font-semibold">
            {p.slice(2, -2)}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function optionState(opt: string, value: unknown, q: Question, checked: boolean, reveal: boolean): 'idle' | 'selected' | 'correct' | 'wrong' | 'answer' {
  const correct = (Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer]).concat(q.acceptable || []);
  const sel = Array.isArray(value) ? (value as string[]).includes(opt) : value === opt;
  if (checked && sel) return correct.includes(opt) ? 'correct' : 'wrong';
  if (reveal && correct.includes(opt)) return 'answer';
  return sel ? 'selected' : 'idle';
}

export const STATE_CLS = {
  idle: 'border-line bg-card hover:border-primary/50 hover:bg-primary/[0.03]',
  selected: 'border-primary bg-primary/[0.06] ring-4 ring-primary/10',
  correct: 'border-good bg-good/10 text-good anim-pop',
  wrong: 'border-bad bg-bad/10 text-bad anim-shake',
  answer: 'border-good border-dashed bg-good/5',
};
