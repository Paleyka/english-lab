import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Flame, ClipboardCheck, RotateCcw, CheckCircle2, XCircle, MessageCircle, Timer } from 'lucide-react';
import { index, loadTopic, buildPracticeSets, buildChallenge, buildTopicTest, type PracticeSet } from '../lib/content';
import { useProfile, useStore } from '../store/useStore';
import { status } from '../lib/srs';
import { STATUS_COLOR } from '../lib/stats';
import { useStart } from '../lib/useStart';
import { mistakesQuestions } from '../lib/sessions';
import { Button, Card, LevelBadge, Tabs, Empty, Badge } from '../components/ui';
import { Timeline } from '../components/Timeline';
import type { Question } from '../types';

type Tab = 'learn' | 'practice' | 'challenge' | 'test' | 'review';

export default function GrammarTopic() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') as Tab) || 'learn';
  const setTab = (t: Tab) => setSp({ tab: t }, { replace: true });
  const cat = index.grammar.find((c) => c.subtopics.some((s) => s.id === id));
  const sub = cat?.subtopics.find((s) => s.id === id);
  const p = useProfile();
  const update = useStore((s) => s.update);
  const start = useStart();
  const [qs, setQs] = useState<Question[] | null>(null);

  useEffect(() => {
    setQs(null);
    loadTopic(id).then((c) => setQs(c.questions));
    if (sub) update((pp) => void (pp.lastTopic = { id, cat: 'grammar', title: sub.title }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const sets: PracticeSet[] = useMemo(() => (qs ? buildPracticeSets(id, qs) : []), [qs, id]);
  if (!cat || !sub) return <Empty title="Topic not found" action={<Link to="/grammar">Back to Grammar</Link>} />;
  const L = sub.learn;
  const st = status(p.srs[id]);
  const myMistakes = Object.values(p.mistakes).filter((m) => m.topicId === id);
  const idx = cat.subtopics.findIndex((s) => s.id === id);
  const nextSub = cat.subtopics[idx + 1];
  const done = (setId: string) => p.sessions.find((s) => s.kind === `set:${id}:${setId}`);
  const base = { returnTo: `/grammar/${id}?tab=${tab}`, topicIds: [id] };

  return (
    <div>
      <Link to="/grammar" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink mb-3">
        <ArrowLeft size={15} /> {cat.title}
      </Link>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold">{sub.title}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <LevelBadge level={sub.level} />
            <span className="chip bg-soft" style={{ color: STATUS_COLOR[st] }}>
              ● {st}
            </span>
            <span className="text-xs text-mute">
              {sub.counts.sourceItems} authored items · {sub.counts.questions} playable exercises
            </span>
          </div>
        </div>
        {sets.length > 0 && (
          <Button onClick={() => start({ ...base, kind: `set:${id}:${sets[0].id}`, title: `${sub.title} · ${sets[0].title}` }, sets[0].questions)} data-testid="start-practice">
            <Play size={16} /> Start practice
          </Button>
        )}
      </div>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { id: 'learn', label: 'Learn' },
          { id: 'practice', label: `Practice${sets.length ? ` · ${sets.length}` : ''}` },
          { id: 'challenge', label: 'Challenge' },
          { id: 'test', label: 'Test' },
          { id: 'review', label: `Review${myMistakes.length ? ` · ${myMistakes.length}` : ''}` },
        ]}
      />

      {tab === 'learn' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-6">
              <p className="text-lg leading-relaxed">{L.summary}</p>
              {L.forms && (
                <div className="mt-5 grid gap-2">
                  {L.forms.map(([k, v]) => (
                    <div key={k} className="flex items-center gap-3 rounded-[12px] bg-soft px-4 py-2.5">
                      <span className="w-8 h-8 rounded-lg bg-primary text-white font-extrabold flex items-center justify-center">{k}</span>
                      <span className="font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              )}
              {L.use && (
                <div className="mt-5">
                  <h3 className="font-bold mb-2">When do we use it?</h3>
                  <ul className="space-y-1.5">
                    {L.use.map((u) => (
                      <li key={u} className="flex gap-2">
                        <span className="text-primary mt-1.5 w-1.5 h-1.5 rounded-full bg-primary flex-none" />
                        {u}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
            {L.timeline && <Timeline preset={L.timeline} />}
            {L.table && (
              <Card className="p-0 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-soft">
                      {L.table.head.map((h) => (
                        <th key={h} className="text-left px-4 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {L.table.rows.map((r, k) => (
                      <tr key={k} className="border-t border-line">
                        {r.map((c, j) => (
                          <td key={j} className="px-4 py-3 align-top">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
            {L.examples && (
              <Card className="p-6">
                <h3 className="font-bold mb-3">Examples</h3>
                <ul className="space-y-2">
                  {L.examples.map((e) => (
                    <li key={e} className="pl-3 border-l-[3px] border-primary/40">
                      {e}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
          <div className="space-y-4">
            {L.mistakes && (
              <Card className="p-5">
                <h3 className="font-bold mb-3">Typical mistakes</h3>
                <ul className="space-y-3 text-sm">
                  {L.mistakes.map(([w, r]) => (
                    <li key={w}>
                      <div className="flex gap-2 text-bad">
                        <XCircle size={16} className="flex-none mt-0.5" />
                        <s>{w}</s>
                      </div>
                      <div className="flex gap-2 text-good mt-1">
                        <CheckCircle2 size={16} className="flex-none mt-0.5" />
                        {r}
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {L.signal && (
              <Card className="p-5">
                <h3 className="font-bold mb-2">Signal words</h3>
                <div className="flex flex-wrap gap-1.5">
                  {L.signal.map((s) => (
                    <span key={s} className="chip bg-primary/10 text-primary">
                      {s}
                    </span>
                  ))}
                </div>
              </Card>
            )}
            {L.compare && (
              <Card className="p-5">
                <h3 className="font-bold mb-2">Compare</h3>
                <p className="text-sm">{L.compare}</p>
              </Card>
            )}
            {sub.discussion.length > 0 && (
              <Card className="p-5">
                <h3 className="font-bold mb-2 flex items-center gap-2">
                  <MessageCircle size={16} className="text-primary" /> Talk about it
                </h3>
                <ul className="text-sm space-y-2">
                  {sub.discussion.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </Card>
            )}
            <Button className="w-full" onClick={() => setTab('practice')}>
              Go to practice
            </Button>
          </div>
        </div>
      )}

      {tab === 'practice' && (
        <div>
          {!qs ? (
            <div className="text-mute">Loading…</div>
          ) : sets.length === 0 ? (
            <Empty title="No exercises yet" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sets.map((s, k) => {
                const d = done(s.id);
                return (
                  <Card key={s.id} className="p-5" onClick={() => start({ ...base, kind: `set:${id}:${s.id}`, title: `${sub.title} · ${s.title}` }, s.questions)}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-mute">EXERCISE {k + 1}</span>
                      {d && <Badge color={d.correct / d.total >= 0.8 ? 'good' : 'tests'}>{Math.round((d.correct / d.total) * 100)}%</Badge>}
                    </div>
                    <h3 className="font-bold mt-1.5">{s.title}</h3>
                    <p className="text-xs text-mute mt-1">{s.mechanic}</p>
                    <div className="text-sm font-semibold text-primary mt-3">{s.questions.length} questions →</div>
                  </Card>
                );
              })}
              <Card className="p-5 border-dashed" onClick={() => start({ ...base, kind: 'timed', mode: 'timed', timeLimitSec: 90, hints: false, title: `${sub.title} · Timed challenge` }, sets.flatMap((s) => s.questions).filter((q) => ['multiple_choice', 'click_option', 'correct_incorrect'].includes(q.type)))}>
                <div className="text-xs font-bold text-tests flex items-center gap-1">
                  <Timer size={13} /> TIMED
                </div>
                <h3 className="font-bold mt-1.5">90-second sprint</h3>
                <p className="text-xs text-mute mt-1">Answer as many as you can before time runs out.</p>
              </Card>
            </div>
          )}
          {nextSub && (
            <div className="mt-6 text-sm text-mute">
              Next subtopic:{' '}
              <Link className="text-primary font-semibold" to={`/grammar/${nextSub.id}`}>
                {nextSub.title} →
              </Link>
            </div>
          )}
        </div>
      )}

      {tab === 'challenge' && (
        <Card className="p-6 max-w-2xl">
          <Flame className="text-tests" />
          <h3 className="text-xl font-bold mt-2">Challenge: {sub.title}</h3>
          <p className="text-mute mt-1">Harder items, exceptions and look-alike structures from the rest of {cat.title}. Expect to type answers and to choose between close forms.</p>
          <Button className="mt-5" onClick={async () => start({ ...base, kind: 'challenge', title: `${sub.title} · Challenge` }, await buildChallenge(id))} data-testid="start-challenge">
            Start challenge
          </Button>
        </Card>
      )}

      {tab === 'test' && (
        <Card className="p-6 max-w-2xl">
          <ClipboardCheck className="text-tests" />
          <h3 className="text-xl font-bold mt-2">Final test · 20 questions</h3>
          <p className="text-mute mt-1">No hints and no instant feedback. You can move between questions and change your answers. Results and a full review appear at the end.</p>
          <ul className="text-sm text-mute mt-3 space-y-1">
            <li>• Time limit: 20 minutes</li>
            <li>• Mixed mechanics: choice, typing, error spotting</li>
          </ul>
          <Button className="mt-5" onClick={async () => start({ ...base, kind: 'test', mode: 'exam', hints: false, timeLimitSec: 20 * 60, title: `${sub.title} · Test` }, await buildTopicTest(id))} data-testid="start-test">
            Start test
          </Button>
        </Card>
      )}

      {tab === 'review' && (
        <Card className="p-6 max-w-2xl">
          <RotateCcw className="text-bad" />
          <h3 className="text-xl font-bold mt-2">Review your mistakes</h3>
          {myMistakes.length === 0 ? (
            <p className="text-mute mt-1">You have no open mistakes in this subtopic. Questions you answer incorrectly will appear here until you get them right.</p>
          ) : (
            <>
              <p className="text-mute mt-1">{myMistakes.length} question(s) to fix. Each one disappears once you answer it correctly.</p>
              <Button className="mt-5" onClick={async () => start({ ...base, kind: 'mistakes', title: `${sub.title} · Review` }, (await mistakesQuestions({ ...p, mistakes: Object.fromEntries(myMistakes.map((m) => [m.qid, m])) }, 40)))}>
                Review {myMistakes.length} question(s)
              </Button>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
