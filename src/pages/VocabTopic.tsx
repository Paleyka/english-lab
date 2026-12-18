import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Layers, ClipboardCheck, RotateCcw, Timer, Search } from 'lucide-react';
import { index, loadTopic, buildPracticeSets, buildTopicTest } from '../lib/content';
import { useProfile, useStore } from '../store/useStore';
import { status } from '../lib/srs';
import { STATUS_COLOR } from '../lib/stats';
import { useStart } from '../lib/useStart';
import { mistakesQuestions, spread } from '../lib/sessions';
import { shuffle } from '../lib/random';
import { Button, Card, LevelBadge, Tabs, Empty, Toggle, Badge } from '../components/ui';
import { WordDetails } from '../components/WordCard';
import type { TopicChunk } from '../types';

type Tab = 'words' | 'practice' | 'test' | 'review';

export default function VocabTopic() {
  const { id = '' } = useParams();
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') as Tab) || 'words';
  const setTab = (t: Tab) => setSp({ tab: t }, { replace: true });
  const group = index.vocabulary.find((g) => g.topics.some((t) => t.id === id));
  const topic = group?.topics.find((t) => t.id === id);
  const p = useProfile();
  const update = useStore((s) => s.update);
  const setSettings = useStore((s) => s.setSettings);
  const start = useStart();
  const [chunk, setChunk] = useState<TopicChunk | null>(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    setChunk(null);
    loadTopic(id).then(setChunk);
    if (topic) update((pp) => void (pp.lastTopic = { id, cat: 'vocabulary', title: topic.title }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const sets = useMemo(() => (chunk ? buildPracticeSets(id, chunk.questions) : []), [chunk, id]);
  if (!group || !topic) return <Empty title="Topic not found" action={<Link to="/vocabulary">Back</Link>} />;
  const words = (chunk?.words || []).filter((w) => !filter || (w.word + w.def).toLowerCase().includes(filter.toLowerCase()));
  const myMistakes = Object.values(p.mistakes).filter((m) => m.topicId === id);
  const base = { returnTo: `/vocabulary/${id}?tab=${tab}`, topicIds: [id] };
  const flash = () => start({ ...base, kind: 'flashcards', title: `${topic.title} · Flashcards`, hints: false }, shuffle(chunk!.questions.filter((q) => q.type === 'flashcard')));

  return (
    <div>
      <Link to="/vocabulary" className="inline-flex items-center gap-1 text-sm text-mute hover:text-ink mb-3">
        <ArrowLeft size={15} /> {group.title}
      </Link>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <div className="flex-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold">{topic.title}</h1>
          <p className="text-mute mt-1">{topic.blurb}</p>
          <div className="flex items-center gap-2 mt-2">
            <LevelBadge level={topic.level} />
            <span className="text-xs text-mute">
              {topic.counts.words} words · {topic.counts.sourceItems} exercises
            </span>
          </div>
        </div>
        {chunk && (
          <Button variant="good" onClick={flash} data-testid="flashcards">
            <Layers size={16} /> Flashcards
          </Button>
        )}
      </div>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        className="mb-6"
        tabs={[
          { id: 'words', label: `Words · ${topic.counts.words}` },
          { id: 'practice', label: `Practice${sets.length ? ` · ${sets.length}` : ''}` },
          { id: 'test', label: 'Test' },
          { id: 'review', label: `Review${myMistakes.length ? ` · ${myMistakes.length}` : ''}` },
        ]}
      />
      {!chunk && <div className="text-mute">Loading…</div>}
      {chunk && tab === 'words' && (
        <div>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
              <input className="input w-full pl-9 py-2 text-sm" placeholder="Filter words…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </div>
            <Toggle checked={p.settings.showRu} onChange={(v) => setSettings({ showRu: v })} label="Russian translation" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {words.map((w) => {
              const st = status(p.srs[w.id]);
              return (
                <Card key={w.id} className="p-5 relative">
                  <span className="absolute top-4 right-4 text-[0.7rem] font-bold" style={{ color: STATUS_COLOR[st] }}>
                    {st}
                  </span>
                  <WordDetails w={w} />
                </Card>
              );
            })}
          </div>
        </div>
      )}
      {chunk && tab === 'practice' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Card className="p-5 bg-vocab/[0.05]" onClick={flash}>
            <div className="text-xs font-bold text-vocab">FLASHCARDS</div>
            <h3 className="font-bold mt-1.5">Learn the words</h3>
            <p className="text-xs text-mute mt-1">Flip, listen, and rate yourself.</p>
          </Card>
          {sets.map((s, k) => {
            const d = p.sessions.find((x) => x.kind === `set:${id}:${s.id}`);
            return (
              <Card key={s.id} className="p-5" onClick={() => start({ ...base, kind: `set:${id}:${s.id}`, title: `${topic.title} · ${s.title}` }, spread(s.questions))}>
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-mute">EXERCISE {k + 1}</span>
                  {d && <Badge color={d.correct / d.total >= 0.8 ? 'good' : 'tests'}>{Math.round((d.correct / d.total) * 100)}%</Badge>}
                </div>
                <h3 className="font-bold mt-1.5">{s.title}</h3>
                <div className="text-sm font-semibold text-vocab mt-3">{s.questions.length} questions →</div>
              </Card>
            );
          })}
          <Card className="p-5 border-dashed" onClick={() => start({ ...base, kind: 'timed', mode: 'timed', timeLimitSec: 60, hints: false, title: `${topic.title} · Timed quiz` }, shuffle(chunk.questions.filter((q) => q.type === 'multiple_choice')))}>
            <div className="text-xs font-bold text-tests flex items-center gap-1">
              <Timer size={13} /> TIMED
            </div>
            <h3 className="font-bold mt-1.5">60-second vocabulary quiz</h3>
          </Card>
        </div>
      )}
      {chunk && tab === 'test' && (
        <Card className="p-6 max-w-2xl">
          <ClipboardCheck className="text-tests" />
          <h3 className="text-xl font-bold mt-2">Topic test · 20 questions</h3>
          <p className="text-mute mt-1">No hints or instant feedback. Full review at the end.</p>
          <Button className="mt-5" onClick={async () => start({ ...base, kind: 'test', mode: 'exam', hints: false, timeLimitSec: 15 * 60, title: `${topic.title} · Test` }, await buildTopicTest(id))}>
            Start test
          </Button>
        </Card>
      )}
      {chunk && tab === 'review' && (
        <Card className="p-6 max-w-2xl">
          <RotateCcw className="text-bad" />
          <h3 className="text-xl font-bold mt-2">Review your mistakes</h3>
          {myMistakes.length === 0 ? (
            <p className="text-mute mt-1">No open mistakes in this topic.</p>
          ) : (
            <Button className="mt-5" onClick={async () => start({ ...base, kind: 'mistakes', title: `${topic.title} · Review` }, await mistakesQuestions({ ...p, mistakes: Object.fromEntries(myMistakes.map((m) => [m.qid, m])) }, 40))}>
              Review {myMistakes.length} question(s)
            </Button>
          )}
        </Card>
      )}
    </div>
  );
}
