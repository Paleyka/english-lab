import { useEffect, useRef } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { cx, Button } from '../../components/ui';
import { isWordToken } from '../../lib/variants';
import type { FindMistakeResponse } from '../../lib/grade';
import type { MechProps } from './common';

export function FindMistake({ q, value, onChange, checked, result, reveal, disabled, onSubmit }: MechProps<FindMistakeResponse>) {
  const v = value || { token: null, correction: '' };
  const tokens = q.tokens || [];
  const errTok = q.errors?.[0]?.token;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (v.token != null && v.token >= 0) inputRef.current?.focus();
  }, [v.token]);
  return (
    <div className="space-y-5">
      <p className="text-xl sm:text-2xl font-semibold leading-[2.2] flex flex-wrap gap-x-1 gap-y-1">
        {tokens.map((t, i) => {
          if (!isWordToken(t)) return <span key={i} className="-ml-1">{t}</span>;
          const sel = v.token === i;
          const showErr = reveal && errTok === i;
          return (
            <button key={i} disabled={disabled} onClick={() => onChange({ token: i, correction: sel ? v.correction : '' })} data-testid="token" data-idx={i} className={cx('focus-ring px-1 rounded-md transition border-b-2', sel ? (checked ? (result?.correct ? 'bg-good/15 border-good text-good' : 'bg-bad/15 border-bad text-bad') : 'bg-primary/15 border-primary text-primary') : showErr ? 'bg-bad/10 border-bad' : 'border-transparent hover:bg-soft hover:border-line')}>
              {t}
            </button>
          );
        })}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {v.token != null && v.token >= 0 ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-mute">
              Replace <b className="text-ink">“{tokens[v.token]}”</b> with:
            </span>
            <input ref={inputRef} data-testid="correction" className="input" disabled={disabled} value={v.correction} onChange={(e) => onChange({ token: v.token, correction: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onSubmit?.())} placeholder="correct form" autoCapitalize="off" spellCheck={false} />
          </div>
        ) : (
          <span className="text-sm text-mute">Click the word or phrase that is wrong.</span>
        )}
        <Button variant={v.token === -1 ? 'primary' : 'outline'} size="sm" disabled={disabled} onClick={() => onChange({ token: -1, correction: '' })} data-testid="no-mistakes">
          <CheckCircle2 size={15} /> No mistakes
        </Button>
      </div>
      {reveal && !result?.correct && (
        <p className="text-good font-semibold">{q.errors?.length ? `“${tokens[errTok!]}” → ${q.errors[0].corrections[0]}` : 'This sentence is correct.'}</p>
      )}
    </div>
  );
}

export function ErrorParagraph({ q, value, onChange, checked, result, reveal, disabled }: MechProps<Record<number, string>>) {
  const v = value || {};
  const tokens = q.tokens || [];
  const errMap = new Map((q.errors || []).map((e, k) => [e.token, k]));
  const toggle = (i: number) => {
    if (disabled) return;
    const next = { ...v };
    if (i in next) delete next[i];
    else next[i] = '';
    onChange(next);
  };
  return (
    <div className="space-y-5">
      {q.title && <h3 className="font-bold text-lg">{q.title}</h3>}
      <p className="text-lg leading-[2.3]">
        {tokens.map((t, i) => {
          if (!isWordToken(t)) return <span key={i}>{t} </span>;
          const flagged = i in v;
          const k = errMap.get(i);
          const partOk = checked && k !== undefined ? result?.parts?.[k] : undefined;
          return (
            <span key={i} className="inline-flex items-baseline">
              <button disabled={disabled} onClick={() => toggle(i)} data-testid="token" data-idx={i} className={cx('focus-ring px-0.5 rounded transition', flagged ? (checked ? (partOk ? 'bg-good/15 text-good line-through' : 'bg-bad/15 text-bad line-through') : 'bg-primary/15 text-primary line-through') : reveal && k !== undefined ? 'bg-bad/10 underline decoration-bad decoration-2' : 'hover:bg-soft')}>
                {t}
              </button>
              {flagged && (
                <input
                  data-testid="correction"
                  data-idx={i}
                  className="input py-0 px-2 mx-1 text-base w-28"
                  autoFocus
                  disabled={disabled}
                  value={v[i]}
                  onChange={(e) => onChange({ ...v, [i]: e.target.value })}
                  placeholder="correction"
                  autoCapitalize="off"
                  spellCheck={false}
                />
              )}
              {reveal && k !== undefined && !partOk && <span className="text-good font-semibold text-sm mx-1">→ {q.errors![k].corrections[0]}</span>}{' '}
            </span>
          );
        })}
      </p>
      <p className="text-xs text-mute">Click a word to mark it as wrong and type the correction. Click again to unmark. Found: {Object.keys(v).length} / {(q.errors || []).length}</p>
    </div>
  );
}
