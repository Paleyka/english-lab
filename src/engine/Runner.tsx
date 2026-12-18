import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Lightbulb, Eye, SkipForward, Check, X, Heart, Timer, Maximize2, Minimize2, MessageCircle, GraduationCap, LogOut, Flag, Grid3x3, Type } from 'lucide-react';
import type { GradeResult, Question } from '../types';
import { grade, isAnswered, correctSentence, allowsSelfAssessment, expectedText } from '../lib/grade';
import { shuffle } from '../lib/random';
import { TYPE_LABEL } from '../lib/variants';
import { index } from '../lib/content';
import { pickQuestions, type ActiveSession } from '../lib/sessions';
import { useStore, useProfile } from '../store/useStore';
import { MECHANICS, SINGLE_OPTION_TYPES } from './registry';
import { Button, LevelBadge, Modal, ProgressBar, cx } from '../components/ui';
import { Results, type ItemResult } from './Results';

interface QState {
  response?: unknown;
  checked: boolean;
  result?: GradeResult;
  attempts: number;
  hinted: boolean;
  revealed: boolean;
  recorded: boolean;
  final?: boolean; // resolved
  hintText?: string;
  selfAssessed?: boolean;
  ms: number;
}

const fresh = (): QState => ({ checked: false, attempts: 0, hinted: false, revealed: false, recorded: false, ms: 0 });

function learnFor(topicId: string) {
  for (const c of index.grammar) for (const s of c.subtopics) if (s.id === topicId) return s.learn;
  return undefined;
}

function makeHint(q: Question): string {
  if (q.hint) return q.hint;
  const ans = expectedText(q);
  if (['multiple_choice', 'click_option', 'drag_drop', 'context_detective'].includes(q.type) && q.options) {
    const wrong = q.options.filter((o) => o !== ans);
    return `It is not “${wrong[0]}”. ${q.explanation.split('.')[0]}.`;
  }
  if (q.type === 'fill_gap' || q.type === 'transformation') return `The answer starts with “${ans.split(' ').slice(0, 1).join(' ').slice(0, Math.max(1, Math.ceil(ans.length / 4)))}…” (${ans.split(' ').length} word${ans.split(' ').length > 1 ? 's' : ''}).`;
  if (q.type === 'sentence_builder') return `The sentence starts with “${String(ans).split(' ')[0]}”.`;
  if (q.type === 'find_mistake') return q.errors?.length ? `Look closely at “${q.tokens![q.errors[0].token]}”.` : 'Read the sentence carefully — maybe nothing is wrong.';
  if (q.type === 'correct_incorrect') return q.explanation.split('.')[0] + '.';
  return q.explanation.split('.')[0] + '.';
}

export function Runner({ session, onExit }: { session: ActiveSession; onExit: () => void }) {
  const { config } = session;
  const profile = useProfile();
  const recordAnswer = useStore((s) => s.recordAnswer);
  const recordSession = useStore((s) => s.recordSession);
  const toggleBookmark = useStore((s) => s.toggleBookmark);
  const addSeconds = useStore((s) => s.addSeconds);

  const prep = useCallback(
    (qs: Question[]) =>
      qs.map((q) => (q.options && SINGLE_OPTION_TYPES.includes(q.type) && q.type !== 'correct_incorrect' ? { ...q, options: shuffle(q.options, q.id + session.startedAt) } : q.type === 'multi_select' && q.options ? { ...q, options: shuffle(q.options, q.id + session.startedAt) } : q)),
    [session.startedAt],
  );
  const [questions, setQuestions] = useState<Question[]>(() => prep(session.questions));
  const [i, setI] = useState(0);
  const [states, setStates] = useState<Record<number, QState>>({});
  const [finished, setFinished] = useState(false);
  const [lives, setLives] = useState(config.lives ?? 3);
  const [timeLeft, setTimeLeft] = useState(config.timeLimitSec ?? 0);
  const [explain, setExplain] = useState(false);
  const [discuss, setDiscuss] = useState(false);
  const [palette, setPalette] = useState(false);
  const [full, setFull] = useState(false);
  const [scale, setScale] = useState(config.fontScale ?? (config.mode === 'teacher' ? 1.25 : 1));
  const [flash, setFlash] = useState<'good' | 'bad' | null>(null);
  const shownAt = useRef(Date.now());
  const startedAt = useRef(Date.now());
  const loadingMore = useRef(false);

  const q = questions[i];
  const st = states[i] || fresh();
  const mode = config.mode;
  const exam = mode === 'exam';
  const teacher = mode === 'teacher';
  const Mech = q ? MECHANICS[q.type] : null;

  const patch = useCallback((idx: number, p: Partial<QState>) => setStates((s) => ({ ...s, [idx]: { ...(s[idx] || fresh()), ...p } })), []);

  // endless: keep the queue topped up
  useEffect(() => {
    if (mode !== 'endless' || !config.endless || loadingMore.current) return;
    if (questions.length - i <= 3) {
      loadingMore.current = true;
      pickQuestions({ ...config.endless, count: 10, weakFirst: true }, profile).then((more) => {
        const last = questions[questions.length - 1];
        const filtered = more.filter((m) => m.sourceId !== last?.sourceId);
        setQuestions((qs) => [...qs, ...prep(filtered)]);
        loadingMore.current = false;
      });
    }
  }, [i, mode, config.endless, questions, profile, prep]);

  // whole-session timer
  useEffect(() => {
    if (!config.timeLimitSec || finished) return;
    const t = setInterval(() => setTimeLeft((x) => x - 1), 1000);
    return () => clearInterval(t);
  }, [config.timeLimitSec, finished]);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [i]);

  const record = useCallback(
    (idx: number, s: QState, correct: boolean) => {
      if (s.recorded || teacher) return;
      const qq = questions[idx];
      recordAnswer({ q: qq, correct, firstTry: s.attempts <= 1 && !s.revealed, hinted: s.hinted || s.revealed, ms: Math.min(180000, Date.now() - shownAt.current), given: s.result?.given });
    },
    [questions, recordAnswer, teacher],
  );

  const finish = useCallback(
    (finalStates?: Record<number, QState>) => {
      const sts = finalStates || states;
      if (exam) {
        // grade everything now
        const graded: Record<number, QState> = {};
        questions.forEach((qq, k) => {
          const s0 = sts[k] || fresh();
          const res = s0.response !== undefined ? grade(qq, s0.response) : { correct: false, score: 0, expected: expectedText(qq) };
          graded[k] = { ...s0, checked: true, result: res, attempts: 1, final: true };
          recordAnswer({ q: qq, correct: res.correct, firstTry: true, hinted: false, ms: 0, given: res.given });
          graded[k].recorded = true;
        });
        setStates(graded);
      } else {
        // unresolved but attempted questions count as wrong
        Object.entries(sts).forEach(([k, s]) => {
          if (!s.recorded && s.attempts > 0) record(Number(k), s, !!s.result?.correct);
        });
      }
      const all = exam ? questions.map((qq, k) => (sts[k]?.response !== undefined ? grade(qq, sts[k].response).correct : false)) : questions.map((_, k) => !!sts[k]?.result?.correct);
      const answeredCount = exam ? questions.length : Object.values(sts).filter((s) => s.attempts > 0).length;
      const correct = all.filter(Boolean).length;
      const firstTry = exam ? correct : Object.values(sts).filter((s) => s.result?.correct && s.attempts === 1 && !s.hinted && !s.revealed).length;
      const ms = Date.now() - startedAt.current;
      if (!teacher && answeredCount > 0) {
        recordSession({ kind: config.kind, title: config.title, total: answeredCount, correct, firstTry, ms, topicIds: Array.from(new Set(questions.map((x) => x.topicId))), testId: config.testId });
        addSeconds(Math.round(Math.min(ms, answeredCount * 180000) / 1000));
        useStore.getState().update((p) => {
          if (mode === 'survival') p.records.survival = Math.max(p.records.survival, correct);
          if (mode === 'timed' && config.timeLimitSec) p.records.timed[config.timeLimitSec] = Math.max(p.records.timed[config.timeLimitSec] || 0, correct);
          let run = 0;
          let best = 0;
          for (const ok of all) {
            run = ok ? run + 1 : 0;
            best = Math.max(best, run);
          }
          p.records.bestStreak = Math.max(p.records.bestStreak, best);
        });
      }
      setFinished(true);
    },
    [states, exam, questions, record, recordAnswer, recordSession, addSeconds, config, mode, teacher],
  );

  useEffect(() => {
    if (config.timeLimitSec && timeLeft <= 0 && !finished) finish();
  }, [timeLeft, config.timeLimitSec, finished, finish]);

  const next = useCallback(() => {
    const s = states[i] || fresh();
    if (!exam && !s.recorded && s.attempts > 0 && !s.result?.correct) {
      record(i, s, false);
      patch(i, { recorded: true });
    }
    if (i < questions.length - 1) setI(i + 1);
    else if (mode !== 'endless') finish();
  }, [states, i, exam, questions.length, record, patch, finish, mode]);

  const prev = () => i > 0 && setI(i - 1);

  const check = useCallback((responseOverride?: unknown) => {
    if (!q || st.final) return;
    const response = responseOverride !== undefined ? responseOverride : st.response;
    if (!isAnswered(q, response)) return;
    const res = grade(q, response);
    const attempts = st.attempts + 1;
    const ns: QState = { ...st, response, checked: true, result: res, attempts };
    setFlash(res.correct ? 'good' : 'bad');
    setTimeout(() => setFlash(null), 500);
    if (res.correct) {
      ns.final = true;
      record(i, ns, true);
      ns.recorded = true;
    } else if (mode === 'survival' || mode === 'timed') {
      ns.final = true;
      record(i, ns, false);
      ns.recorded = true;
      if (mode === 'survival') {
        const l = lives - 1;
        setLives(l);
        if (l <= 0) {
          const all = { ...states, [i]: ns };
          setStates(all);
          setTimeout(() => finish(all), 900);
          return;
        }
      }
    }
    patch(i, ns);
    if (mode === 'timed') setTimeout(() => (i < questions.length - 1 ? setI((x) => x + 1) : finish({ ...states, [i]: ns })), res.correct ? 450 : 1100);
  }, [q, st, record, i, mode, lives, states, patch, finish, questions.length]);

  const setResponse = (v: unknown) => {
    if (st.final && !exam) return;
    if (q?.type === 'flashcard' && !exam) {
      check(v);
      return;
    }
    patch(i, { response: v, checked: false, result: exam ? undefined : st.result && !st.final ? undefined : st.result });
  };

  const hint = () => {
    if (!config.hints || exam || !q) return;
    patch(i, { hinted: true, hintText: makeHint(q) });
  };
  const reveal = () => {
    if (!q) return;
    const ns: QState = { ...st, revealed: true, final: true, checked: st.checked, attempts: Math.max(1, st.attempts) };
    if (!st.recorded && !teacher) {
      record(i, ns, false);
      ns.recorded = true;
    }
    patch(i, ns);
  };
  const tryAgain = () => patch(i, { checked: false, result: undefined, response: undefined });
  const selfAssess = () => {
    const ns: QState = { ...st, selfAssessed: true, final: true, result: { ...(st.result as GradeResult), correct: true, score: 1 } };
    if (!st.recorded) {
      record(i, { ...ns }, true);
      ns.recorded = true;
    }
    patch(i, ns);
  };

  // keyboard shortcuts (ignored while typing)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || !q) return;
      const tag = (e.target as HTMLElement)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement)?.isContentEditable;
      if (e.key === 'Enter' && !typing) {
        if (explain || discuss || palette) return;
        e.preventDefault();
        if (exam || (teacher && !config.autoCheck)) next();
        else if (st.final) next();
        else if (st.checked && !st.result?.correct) tryAgain();
        else check();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key) && q.options) {
        const opt = q.options[Number(e.key) - 1];
        if (!opt) return;
        if (q.type === 'multi_select') {
          const cur = (st.response as string[]) || [];
          setResponse(cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt]);
        } else if (SINGLE_OPTION_TYPES.includes(q.type)) setResponse(opt);
      } else if (e.key === 'ArrowRight' && (st.final || exam || teacher)) next();
      else if (e.key === 'ArrowLeft' && (exam || teacher)) prev();
      else if (e.key.toLowerCase() === 'h') hint();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  const correctCount = Object.values(states).filter((s) => s.result?.correct && !exam).length;
  const learn = q ? learnFor(q.topicId) : undefined;
  const bookmarked = q ? profile.bookmarks.includes(q.id) : false;

  if (finished) {
    const items: ItemResult[] = questions
      .map((qq, k) => ({ q: qq, s: states[k] }))
      .filter((x) => exam || (x.s && x.s.attempts > 0) || x.s?.revealed)
      .map(({ q: qq, s }) => ({ q: qq, correct: !!s?.result?.correct, firstTry: !!s?.result?.correct && s.attempts === 1 && !s.hinted && !s.revealed, given: s?.result?.given, hinted: !!s?.hinted }));
    return <Results config={config} items={items} ms={Date.now() - startedAt.current} onExit={onExit} />;
  }
  if (!q || !Mech) return <div className="p-10 text-center text-mute">No questions available for this selection.</div>;

  const progress = mode === 'endless' ? (i % 10) / 10 : (i + (st.final ? 1 : 0)) / questions.length;

  return (
    <div className={cx('min-h-[calc(100vh-4rem)] flex flex-col', full && 'fixed inset-0 z-40 bg-bg overflow-auto')} style={{ fontSize: `${scale}rem` }}>
      {/* top bar */}
      <div className="sticky top-0 z-20 bg-bg/85 backdrop-blur border-b border-line">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => (confirmExit(states, exam) ? onExit() : undefined)} className="focus-ring p-2 -ml-2 rounded-xl text-mute hover:text-ink hover:bg-soft" aria-label="Exit session" title="Exit">
              <LogOut size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold truncate">
                <span className="truncate">{config.title}</span>
                <LevelBadge level={q.level} />
              </div>
              <div className="text-xs text-mute truncate">
                {q.topic} · {TYPE_LABEL[q.type]}
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm font-semibold">
              {mode === 'survival' && (
                <span className="flex gap-0.5" aria-label={`${lives} lives`}>
                  {Array.from({ length: config.lives ?? 3 }).map((_, k) => (
                    <Heart key={k} size={18} className={k < lives ? 'fill-bad text-bad' : 'text-line'} />
                  ))}
                </span>
              )}
              {config.timeLimitSec ? (
                <span className={cx('flex items-center gap-1 tabular-nums', timeLeft <= 10 && 'text-bad')} data-testid="timer">
                  <Timer size={16} /> {Math.floor(Math.max(0, timeLeft) / 60)}:{String(Math.max(0, timeLeft) % 60).padStart(2, '0')}
                </span>
              ) : null}
              {!exam && !teacher && (
                <span className="flex items-center gap-1 text-good" title="Correct answers">
                  <Check size={16} /> {correctCount}
                </span>
              )}
              <span className="text-mute tabular-nums">
                {i + 1}
                {mode !== 'endless' && `/${questions.length}`}
              </span>
            </div>
          </div>
          <ProgressBar value={progress} className="mt-3" height={6} color={q.category === 'vocabulary' ? '#0eaa83' : exam ? '#f59e42' : '#635bff'} />
        </div>
      </div>

      {/* question */}
      <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-10">
        <AnimatePresence mode="wait">
          <motion.div key={q.id + i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            <div className={cx('card p-5 sm:p-8 transition-shadow', flash === 'good' && 'ring-4 ring-good/25', flash === 'bad' && 'ring-4 ring-bad/20')}>
              <div className="text-sm font-semibold text-mute mb-5">{q.instruction}</div>
              <Mech q={q} value={st.response} onChange={setResponse} checked={st.checked && !exam} result={st.result} reveal={(st.revealed && config.showAnswers !== false) || (st.revealed && teacher)} disabled={!exam && (!!st.final || (st.checked && !st.result?.correct))} onSubmit={() => (st.final ? next() : exam ? next() : q.type === 'flashcard' ? undefined : check())} />
            </div>

            {/* hint */}
            {st.hintText && !st.final && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[14px] bg-tests/10 text-[0.95rem] p-4 flex gap-3">
                <Lightbulb size={18} className="text-tests flex-none mt-0.5" />
                <span>{st.hintText}</span>
              </motion.div>
            )}

            {/* feedback */}
            {!exam && (st.checked || st.revealed) && <Feedback q={q} st={st} onTryAgain={tryAgain} onReveal={reveal} onHint={config.hints ? hint : undefined} onSelf={selfAssess} mode={mode} teacher={teacher} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* bottom bar */}
      <div className="sticky bottom-0 z-20 bg-bg/90 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-3 flex items-center gap-1.5 sm:gap-2">
          <IconBtn label="Previous" onClick={prev} disabled={i === 0 || !(exam || teacher || st.final)}>
            <ArrowLeft size={18} />
          </IconBtn>
          {config.hints && !exam && (
            <IconBtn label="Hint (H)" onClick={hint} disabled={!!st.final}>
              <Lightbulb size={18} />
            </IconBtn>
          )}
          <IconBtn label={bookmarked ? 'Remove bookmark' : 'Bookmark'} onClick={() => toggleBookmark(q.id)} active={bookmarked}>
            {bookmarked ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
          </IconBtn>
          <IconBtn label="Explain" onClick={() => setExplain(true)}>
            <GraduationCap size={18} />
          </IconBtn>
          {q.discussion && (
            <IconBtn label="Discuss" onClick={() => setDiscuss(true)}>
              <MessageCircle size={18} />
            </IconBtn>
          )}
          {(exam || teacher) && (
            <IconBtn label="All questions" onClick={() => setPalette(true)}>
              <Grid3x3 size={18} />
            </IconBtn>
          )}
          {teacher && (
            <IconBtn label="Text size" onClick={() => setScale((s) => (s >= 1.6 ? 1 : +(s + 0.15).toFixed(2)))}>
              <Type size={18} />
            </IconBtn>
          )}
          <IconBtn label={full ? 'Exit full screen (Esc)' : 'Full screen'} onClick={toggleFull} className="hidden sm:inline-flex">
            {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </IconBtn>
          <div className="flex-1" />
          {exam ? (
            <>
              {i < questions.length - 1 ? (
                <Button onClick={next} data-testid="next">
                  Next <ArrowRight size={16} />
                </Button>
              ) : null}
              <Button variant={i === questions.length - 1 ? 'primary' : 'outline'} onClick={() => (unansweredCount(questions, states) === 0 || window.confirm(`${unansweredCount(questions, states)} question(s) unanswered. Finish anyway?`)) && finish()} data-testid="finish">
                <Flag size={16} /> Finish
              </Button>
            </>
          ) : teacher && !config.autoCheck ? (
            <>
              <Button variant="outline" onClick={reveal} data-testid="reveal">
                <Eye size={16} /> Reveal
              </Button>
              <Button onClick={next} data-testid="next">
                {i === questions.length - 1 ? 'Finish' : 'Next'} <ArrowRight size={16} />
              </Button>
            </>
          ) : st.final ? (
            <Button onClick={next} data-testid="next" autoFocus>
              {i === questions.length - 1 && mode !== 'endless' ? 'See results' : 'Next'} <ArrowRight size={16} />
            </Button>
          ) : (
            <>
              {mode !== 'survival' && (
                <Button variant="ghost" onClick={next} data-testid="skip" className="hidden sm:inline-flex">
                  <SkipForward size={16} /> Skip
                </Button>
              )}
              <Button onClick={() => check()} disabled={!isAnswered(q, st.response) || (st.checked && !st.result?.correct)} data-testid="check">
                Check answer
              </Button>
            </>
          )}
          {mode === 'endless' && (
            <Button variant="outline" onClick={() => finish()}>
              End
            </Button>
          )}
        </div>
      </div>

      <Modal open={explain} onClose={() => setExplain(false)} title="Explanation" wide>
        <div className="space-y-4 text-[0.97rem]">
          <p>{q.explanation}</p>
          {correctSentence(q) && (
            <p>
              <span className="text-mute">Correct version: </span>
              <b>{correctSentence(q)}</b>
            </p>
          )}
          {q.example && (
            <p>
              <span className="text-mute">Another example: </span>
              {q.example}
            </p>
          )}
          {learn && (
            <div className="rounded-[14px] bg-soft p-4 space-y-2">
              <div className="font-bold">{q.topic} — rule</div>
              <p>{learn.summary}</p>
              {learn.forms && (
                <ul className="text-sm space-y-1">
                  {learn.forms.map(([a, b]) => (
                    <li key={a}>
                      <b className="text-primary mr-2">{a}</b>
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              {learn.compare && <p className="text-sm text-mute">{learn.compare}</p>}
              {learn.teacher && (
                <p className="text-sm">
                  <b>Teacher note: </b>
                  {learn.teacher}
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>
      <Modal open={discuss} onClose={() => setDiscuss(false)} title="Discuss">
        <p className="text-xl font-semibold leading-relaxed">{q.discussion}</p>
        <p className="text-sm text-mute mt-3">Answer in 3–4 sentences and try to use the structure from this exercise.</p>
      </Modal>
      <Modal open={palette} onClose={() => setPalette(false)} title="Go to question">
        <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
          {questions.map((_, k) => (
            <button key={k} onClick={() => (setI(k), setPalette(false))} className={cx('focus-ring h-10 rounded-[10px] font-semibold text-sm border', k === i ? 'bg-primary text-white border-primary' : states[k]?.response !== undefined ? 'bg-primary/10 border-primary/30' : 'border-line')}>
              {k + 1}
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function unansweredCount(qs: Question[], states: Record<number, QState>) {
  return qs.filter((q, k) => !isAnswered(q, states[k]?.response)).length;
}

function confirmExit(states: Record<number, QState>, exam: boolean) {
  const started = Object.values(states).some((s) => s.response !== undefined);
  if (!started) return true;
  return window.confirm(exam ? 'Leave the test? Your answers will be lost.' : 'Leave this session? Answers you have checked are already saved.');
}

function IconBtn({ label, onClick, children, disabled, active, className }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean; active?: boolean; className?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label} className={cx('focus-ring inline-flex items-center justify-center w-10 h-10 rounded-[12px] transition disabled:opacity-30', active ? 'text-primary bg-primary/10' : 'text-mute hover:text-ink hover:bg-soft', className)}>
      {children}
    </button>
  );
}

function Feedback({ q, st, onTryAgain, onReveal, onHint, onSelf, mode, teacher }: { q: Question; st: QState; onTryAgain: () => void; onReveal: () => void; onHint?: () => void; onSelf: () => void; mode: string; teacher: boolean }) {
  const ok = !!st.result?.correct;
  const sentence = correctSentence(q);
  const canRetry = !st.final && (mode === 'practice' || mode === 'endless' || teacher);
  if (st.revealed && !ok) {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[16px] border border-line bg-card p-5 space-y-2" data-testid="feedback">
        <div className="font-bold flex items-center gap-2">
          <Eye size={18} className="text-primary" /> Correct answer: <span className="text-good">{expectedText(q)}</span>
        </div>
        {sentence && <p className="font-medium">{sentence}</p>}
        <p className="text-[0.95rem]">{q.explanation}</p>
        {q.example && <p className="text-sm text-mute">Another example: {q.example}</p>}
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cx('mt-4 rounded-[16px] p-5 space-y-2 border', ok ? 'bg-good/[0.08] border-good/30' : 'bg-bad/[0.07] border-bad/25')} data-testid="feedback" role="status">
      <div className={cx('font-bold text-lg flex items-center gap-2', ok ? 'text-good' : 'text-bad')}>
        {ok ? (
          <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }} className="w-7 h-7 rounded-full bg-good text-white flex items-center justify-center">
            <Check size={16} />
          </motion.span>
        ) : (
          <span className="w-7 h-7 rounded-full bg-bad text-white flex items-center justify-center">
            <X size={16} />
          </span>
        )}
        {ok ? (st.selfAssessed ? 'Marked as correct' : pickPraise(q.id)) : 'Not quite!'}
      </div>
      {!ok && st.result?.given && (
        <p className="text-[0.95rem]">
          You answered <b>“{st.result.given}”</b>.
        </p>
      )}
      {!ok && typeof st.result?.score === 'number' && st.result.score > 0 && st.result.score < 1 && <p className="text-sm text-mute">Partly right: {Math.round(st.result.score * 100)}%.</p>}
      {(ok || st.final) && sentence && <p className="font-semibold">{sentence}</p>}
      {(ok || st.final) && !ok && <p className="font-semibold">Correct answer: <span className="text-good">{expectedText(q)}</span></p>}
      <p className="text-[0.95rem] text-ink/90">{q.explanation}</p>
      {!ok && q.example && <p className="text-sm text-mute">Another example: {q.example}</p>}
      {!ok && canRetry && (
        <div className="flex flex-wrap gap-2 pt-2">
          <Button size="sm" onClick={onTryAgain} data-testid="try-again">
            Try again
          </Button>
          {onHint && !st.hinted && (
            <Button size="sm" variant="outline" onClick={onHint}>
              <Lightbulb size={14} /> Hint
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onReveal} data-testid="show-answer">
            <Eye size={14} /> Show answer
          </Button>
          {allowsSelfAssessment(q) && (
            <Button size="sm" variant="ghost" onClick={onSelf} title="Use this if your answer means the same and is grammatically correct">
              My answer is also correct
            </Button>
          )}
        </div>
      )}
    </motion.div>
  );
}

const PRAISE = ['Correct!', 'Well done!', 'Exactly right!', 'Great!', 'Spot on!', 'Nice work!'];
function pickPraise(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
  return PRAISE[Math.abs(h) % PRAISE.length];
}
