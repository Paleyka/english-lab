import { motion } from 'framer-motion';
import { Check, X, RotateCcw, ArrowLeft, Clock, Target, Zap } from 'lucide-react';
import type { Question } from '../types';
import { correctSentence, expectedText } from '../lib/grade';
import { TYPE_LABEL } from '../lib/variants';
import { useSession, type SessionConfig } from '../lib/sessions';
import { Button, Ring, cx } from '../components/ui';

export interface ItemResult {
  q: Question;
  correct: boolean;
  firstTry: boolean;
  given?: string;
  hinted: boolean;
}

export function Results({ config, items, ms, onExit }: { config: SessionConfig; items: ItemResult[]; ms: number; onExit: () => void }) {
  const start = useSession((s) => s.start);
  const total = items.length;
  const correct = items.filter((x) => x.correct).length;
  const first = items.filter((x) => x.firstTry).length;
  const pct = total ? correct / total : 0;
  const wrong = items.filter((x) => !x.correct);
  const mins = Math.floor(ms / 60000);
  const secs = Math.round((ms % 60000) / 1000);
  const msg = total === 0 ? 'No questions answered' : pct >= 0.9 ? 'Outstanding!' : pct >= 0.75 ? 'Great work!' : pct >= 0.5 ? 'Good progress' : 'Keep practising';
  const retry = () =>
    start({
      config: { ...config, mode: config.mode === 'exam' || config.mode === 'timed' || config.mode === 'survival' ? 'practice' : config.mode, timeLimitSec: undefined, kind: 'retry', title: `Retry: ${config.title}`, hints: true },
      questions: wrong.map((w) => w.q),
      startedAt: Date.now(),
    });
  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8 text-center">
        <Ring value={pct} size={120} stroke={10} color={pct >= 0.75 ? '#19b77a' : pct >= 0.5 ? '#f59e42' : '#e85d75'}>
          <span className="text-2xl font-extrabold">{Math.round(pct * 100)}%</span>
        </Ring>
        <h2 className="text-2xl font-extrabold mt-4">{msg}</h2>
        <p className="text-mute mt-1">{config.title}</p>
        <div className="grid grid-cols-3 gap-3 mt-6 text-left">
          <div className="rounded-[14px] bg-soft p-3">
            <Target size={16} className="text-primary" />
            <div className="text-xl font-extrabold mt-1">
              {correct}/{total}
            </div>
            <div className="text-xs text-mute">correct</div>
          </div>
          <div className="rounded-[14px] bg-soft p-3">
            <Zap size={16} className="text-good" />
            <div className="text-xl font-extrabold mt-1">{first}</div>
            <div className="text-xs text-mute">first try, no hints</div>
          </div>
          <div className="rounded-[14px] bg-soft p-3">
            <Clock size={16} className="text-tests" />
            <div className="text-xl font-extrabold mt-1">
              {mins}:{String(secs).padStart(2, '0')}
            </div>
            <div className="text-xs text-mute">time</div>
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          <Button variant="outline" onClick={onExit} data-testid="results-back">
            <ArrowLeft size={16} /> Back
          </Button>
          {wrong.length > 0 && (
            <Button onClick={retry} data-testid="retry-mistakes">
              <RotateCcw size={16} /> Practise {wrong.length} mistake{wrong.length > 1 ? 's' : ''} again
            </Button>
          )}
        </div>
      </motion.div>

      {items.length > 0 && (
        <div className="mt-8">
          <h3 className="font-bold text-lg mb-3">Review</h3>
          <div className="space-y-2">
            {items.map(({ q, correct: ok, given, hinted }, k) => (
              <details key={k} className="card p-4 group" open={!ok && items.length <= 25}>
                <summary className="flex items-start gap-3 cursor-pointer list-none">
                  <span className={cx('flex-none mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-white', ok ? 'bg-good' : 'bg-bad')}>{ok ? <Check size={14} /> : <X size={14} />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{q.title || q.original || q.question.replace(/\*\*/g, '') || q.instruction}</div>
                    <div className="text-xs text-mute">
                      {q.topic} · {TYPE_LABEL[q.type]}
                      {hinted ? ' · used hint' : ''}
                    </div>
                  </div>
                </summary>
                <div className="mt-3 pl-9 text-sm space-y-1">
                  {given && !ok && (
                    <div>
                      <span className="text-mute">Your answer: </span>
                      <span className="text-bad font-semibold">{given}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-mute">Correct: </span>
                    <span className="text-good font-semibold">{expectedText(q)}</span>
                  </div>
                  {correctSentence(q) && <div className="font-medium">{correctSentence(q)}</div>}
                  <div className="text-mute">{q.explanation}</div>
                </div>
              </details>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
