import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Target, Play, CalendarCheck, ArrowRight, BookOpenCheck, Languages, AlertTriangle, Sparkles, RotateCcw, Zap, History } from 'lucide-react';
import { useProfile, streakDays } from '../store/useStore';
import { Button, Card, Ring, ProgressBar, LevelBadge, Empty } from '../components/ui';
import { index, topicMeta } from '../lib/content';
import { grammarProgress, vocabProgress, today, weakestTopics, recommended, dueWords, dueTopics } from '../lib/stats';
import { dailyChallenge, pickQuestions, mistakesQuestions } from '../lib/sessions';
import { useStart } from '../lib/useStart';
import { todayKey } from '../lib/random';

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const p = useProfile();
  const start = useStart();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const t = today(p);
  const goal = p.settings.dailyGoal;
  const streak = streakDays(p.days);
  const gp = grammarProgress(p);
  const vp = vocabProgress(p, index.totals.words || 0);
  const weak = weakestTopics(p, 4);
  const recs = recommended(p, 4);
  const due = dueWords(p);
  const dueT = dueTopics(p);
  const dailyDone = p.sessions.some((s) => s.kind === 'daily' && todayKey(new Date(s.at)) === todayKey());
  const mistakes = useMemo(() => Object.values(p.mistakes).sort((a, b) => b.at - a.at).slice(0, 4), [p.mistakes]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[22px] p-6 sm:p-8 text-white bg-gradient-to-br from-[#635bff] via-[#6f5cf5] to-[#3d8bfd]">
        <div className="absolute -right-10 -top-16 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute right-24 -bottom-20 w-48 h-48 rounded-full bg-white/10" />
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/80 font-semibold">{greeting()},</p>
            <h1 className="text-3xl sm:text-4xl font-extrabold mt-1">{p.name}</h1>
            <p className="text-white/85 mt-2 max-w-lg">
              {t.answered === 0 ? 'Ready for today’s practice? Even ten minutes keeps your streak alive.' : t.answered >= goal ? 'Daily goal reached — great consistency! Keep going if you like.' : `${goal - t.answered} more answers to reach today’s goal.`}
            </p>
            <div className="flex flex-wrap gap-2 mt-5">
              {p.lastTopic ? (
                <Button variant="secondary" className="!bg-white !text-primary" onClick={() => nav(`/${p.lastTopic!.cat}/${p.lastTopic!.id}`)} data-testid="continue">
                  <Play size={16} /> Continue: {p.lastTopic.title}
                </Button>
              ) : (
                <Button variant="secondary" className="!bg-white !text-primary" onClick={() => nav('/grammar/present-simple')}>
                  <Play size={16} /> Start with Present Simple
                </Button>
              )}
              <Button variant="ghost" className="!text-white hover:!bg-white/15" disabled={busy} onClick={() => run(async () => start({ kind: 'quick', title: 'Quick Practice · 10', returnTo: '/' }, await pickQuestions({ count: 10, weakFirst: true }, p)))}>
                <Zap size={16} /> Quick 10
              </Button>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="rounded-[18px] bg-white/12 backdrop-blur px-5 py-4 text-center">
              <Ring value={Math.min(1, t.answered / goal)} size={78} stroke={8} color="#ffffff">
                <span className="text-white">
                  {t.answered}/{goal}
                </span>
              </Ring>
              <div className="text-xs font-semibold mt-2 text-white/85 flex items-center gap-1 justify-center">
                <Target size={12} /> Daily goal
              </div>
            </div>
            <div className="rounded-[18px] bg-white/12 backdrop-blur px-5 py-4 text-center min-w-28">
              <Flame size={30} className={streak > 0 ? 'mx-auto text-amber-300' : 'mx-auto text-white/50'} />
              <div className="text-3xl font-extrabold mt-1">{streak}</div>
              <div className="text-xs font-semibold text-white/85">day streak</div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 md:col-span-1 bg-gradient-to-br from-tests/[0.08] to-transparent">
          <div className="flex items-center gap-2 text-tests font-bold text-sm">
            <CalendarCheck size={16} /> Daily Challenge
          </div>
          <h3 className="text-lg font-bold mt-2">15 questions from across the course</h3>
          <p className="text-sm text-mute mt-1">A new mix every day. Same set for everyone using this device today.</p>
          <Button className="mt-4 w-full" variant={dailyDone ? 'outline' : 'primary'} disabled={busy} onClick={() => run(async () => start({ kind: 'daily', title: `Daily Challenge · ${todayKey()}`, returnTo: '/' }, await dailyChallenge()))} data-testid="daily">
            {dailyDone ? 'Completed today — play again' : 'Start the challenge'}
          </Button>
        </Card>
        <Card className="p-5" onClick={() => nav('/grammar')}>
          <div className="flex items-center gap-2 text-grammar font-bold text-sm">
            <BookOpenCheck size={16} /> Grammar progress
          </div>
          <div className="flex items-end justify-between mt-3">
            <div>
              <div className="text-3xl font-extrabold">{Math.round(gp.score * 100)}%</div>
              <div className="text-xs text-mute">
                {gp.started} of {gp.total} subtopics started · {gp.counts.Mastered} mastered
              </div>
            </div>
          </div>
          <ProgressBar value={gp.score} className="mt-3" />
        </Card>
        <Card className="p-5" onClick={() => nav('/vocabulary')}>
          <div className="flex items-center gap-2 text-vocab font-bold text-sm">
            <Languages size={16} /> Vocabulary progress
          </div>
          <div className="text-3xl font-extrabold mt-3">{vp.learned}</div>
          <div className="text-xs text-mute">
            words learned of {vp.total.toLocaleString('en')} · {vp.seen} practised
          </div>
          <ProgressBar value={vp.score} className="mt-3" color="#0eaa83" />
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold flex items-center gap-2">
              <Sparkles size={16} className="text-primary" /> Recommended for you
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {recs.map((r) => (
              <Link key={r.id} to={`/${r.cat}/${r.id}`} className="focus-ring flex items-center gap-3 p-3 rounded-[14px] border border-line hover:border-primary/40 hover:bg-soft/60 transition">
                <span className={`w-9 h-9 rounded-[10px] flex items-center justify-center ${r.cat === 'grammar' ? 'bg-grammar/10 text-grammar' : 'bg-vocab/10 text-vocab'}`}>{r.cat === 'grammar' ? <BookOpenCheck size={17} /> : <Languages size={17} />}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold truncate">{r.title}</div>
                  <div className="text-xs text-mute">{r.reason}</div>
                </div>
                <LevelBadge level={r.level} />
              </Link>
            ))}
          </div>
          {dueT.length > 0 && (
            <div className="mt-4 rounded-[14px] bg-primary/[0.06] p-3 flex items-center gap-3 flex-wrap">
              <History size={18} className="text-primary" />
              <span className="text-sm flex-1">
                <b>{dueT.length}</b> topic{dueT.length > 1 ? 's are' : ' is'} due for spaced review.
              </span>
              <Button size="sm" disabled={busy} onClick={() => run(async () => start({ kind: 'review', title: 'Spaced review', returnTo: '/' }, await pickQuestions({ topicIds: dueT.slice(0, 12), count: 15, weakFirst: true }, p)))}>
                Review now
              </Button>
            </div>
          )}
        </Card>
        <Card className="p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-bad" /> Weakest topics
          </h3>
          {weak.length === 0 ? (
            <p className="text-sm text-mute">Answer at least four questions in a topic to see your weak spots here.</p>
          ) : (
            <div className="space-y-3">
              {weak.map((w) => (
                <Link key={w.topicId} to={`/${w.meta!.cat}/${w.topicId}`} className="block group">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold group-hover:text-primary">{w.meta!.title}</span>
                    <span className="text-mute">{Math.round(w.acc * 100)}%</span>
                  </div>
                  <ProgressBar value={w.acc} color={w.acc < 0.5 ? '#e85d75' : '#f59e42'} height={6} className="mt-1" />
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3">
            <Languages size={16} className="text-vocab" /> Words to review
          </h3>
          {due.length === 0 ? (
            <p className="text-sm text-mute">No words are due. Practise a vocabulary topic and they will appear here on the right day.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {due.slice(0, 14).map((k) => (
                  <span key={k} className="chip bg-vocab/10 text-vocab">
                    {k.split('__')[1].replace(/-/g, ' ')}
                  </span>
                ))}
              </div>
              <Button
                size="sm"
                className="mt-4"
                variant="good"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const topics = Array.from(new Set(due.map((k) => k.split('__')[0])));
                    const qs = await pickQuestions({ topicIds: topics, count: 40, weakFirst: true }, p);
                    start({ kind: 'words', title: 'Words to review', returnTo: '/' }, qs.filter((q) => q.wordId && due.includes(q.wordId)).slice(0, 15));
                  })
                }
              >
                Review {Math.min(15, due.length)} words
              </Button>
            </>
          )}
        </Card>
        <Card className="p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3">
            <RotateCcw size={16} className="text-bad" /> Recent mistakes
          </h3>
          {mistakes.length === 0 ? (
            <p className="text-sm text-mute">No open mistakes. Questions you get wrong will be collected here automatically.</p>
          ) : (
            <>
              <ul className="space-y-2 text-sm">
                {mistakes.map((m) => (
                  <li key={m.qid} className="flex justify-between gap-2">
                    <span className="truncate">{topicMeta(m.topicId)?.title}</span>
                    <span className="text-mute text-xs whitespace-nowrap">×{m.count}</span>
                  </li>
                ))}
              </ul>
              <Button size="sm" className="mt-4" disabled={busy} onClick={() => run(async () => start({ kind: 'mistakes', title: 'Mistakes Review', returnTo: '/' }, await mistakesQuestions(p, 15)))}>
                Fix them now
              </Button>
            </>
          )}
        </Card>
        <Card className="p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3">
            <History size={16} className="text-mute" /> Recent activity
          </h3>
          {p.sessions.length === 0 ? (
            <Empty title="Nothing yet" text="Your finished sessions will appear here." />
          ) : (
            <ul className="space-y-2.5">
              {p.sessions.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-center gap-3 text-sm">
                  <span className="w-10 text-right font-bold" style={{ color: s.correct / s.total >= 0.75 ? '#19b77a' : s.correct / s.total >= 0.5 ? '#f59e42' : '#e85d75' }}>
                    {Math.round((s.correct / Math.max(1, s.total)) * 100)}%
                  </span>
                  <span className="flex-1 truncate">{s.title}</span>
                  <span className="text-xs text-mute">{new Date(s.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <h3 className="font-bold flex items-center gap-2">
              <Zap size={16} className="text-tests" /> Quick Practice
            </h3>
            <p className="text-sm text-mute">Random questions, weighted towards your weak areas.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 15, 20].map((n) => (
              <Button key={n} variant="outline" size="sm" disabled={busy} onClick={() => run(async () => start({ kind: 'quick', title: `Quick Practice · ${n}`, returnTo: '/' }, await pickQuestions({ count: n, weakFirst: true }, p)))}>
                {n} questions
              </Button>
            ))}
            <Button size="sm" variant="ghost" onClick={() => nav('/quick')}>
              More modes <ArrowRight size={14} />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
