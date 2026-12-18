import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Infinity as Inf, Heart, Timer, CalendarCheck, SlidersHorizontal, GraduationCap } from 'lucide-react';
import { PageHeader, Card, Button, Segmented } from '../components/ui';
import { pickQuestions, dailyChallenge } from '../lib/sessions';
import { useStart } from '../lib/useStart';
import { useProfile } from '../store/useStore';
import { todayKey } from '../lib/random';

export default function Quick() {
  const p = useProfile();
  const start = useStart();
  const nav = useNavigate();
  const [count, setCount] = useState(10);
  const [scope, setScope] = useState<'all' | 'grammar' | 'vocab'>('all');
  const [time, setTime] = useState(90);
  const [busy, setBusy] = useState(false);
  const filter = (id: string) => (scope === 'all' ? true : scope === 'grammar' ? !id.includes('__') && isGrammar(id) : !isGrammar(id));
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const topicIds = async () => {
    const { allGrammarSubtopics, allVocabTopics } = await import('../lib/content');
    return [...allGrammarSubtopics().map((s) => s.id), ...allVocabTopics().map((t) => t.id)].filter(filter);
  };
  return (
    <div>
      <PageHeader title="Quick Practice" subtitle="Short sessions and game modes. Questions are weighted towards topics you find difficult." />
      <Card className="p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-end gap-5">
          <div className="space-y-4 flex-1">
            <div>
              <div className="text-sm font-semibold mb-2">How many questions?</div>
              <Segmented value={count} onChange={setCount} options={[5, 10, 15, 20, 30, 50].map((n) => ({ value: n, label: n }))} />
            </div>
            <div>
              <div className="text-sm font-semibold mb-2">From</div>
              <Segmented
                value={scope}
                onChange={setScope}
                options={[
                  { value: 'all', label: 'Everything' },
                  { value: 'grammar', label: 'Grammar' },
                  { value: 'vocab', label: 'Vocabulary' },
                ]}
              />
            </div>
          </div>
          <Button size="lg" disabled={busy} data-testid="start-quick" onClick={() => run(async () => start({ kind: 'quick', title: `Quick Practice · ${count}` }, await pickQuestions({ topicIds: await topicIds(), count, weakFirst: true }, p)))}>
            <Zap size={18} /> Start {count} questions
          </Button>
        </div>
      </Card>
      <h2 className="text-lg font-bold mb-3">Practice modes</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Mode icon={<CalendarCheck />} color="#f59e42" title="Daily Challenge" text="15 questions, new every day." onClick={() => run(async () => start({ kind: 'daily', title: `Daily Challenge · ${todayKey()}` }, await dailyChallenge()))} />
        <Mode icon={<Inf />} color="#635bff" title="Endless Practice" text="Never-ending shuffled questions with priority on weak topics. Stop whenever you like." onClick={() => run(async () => {
          const ids = await topicIds();
          start({ kind: 'endless', mode: 'endless', title: 'Endless Practice', endless: { topicIds: ids, count: 10, weakFirst: true } }, await pickQuestions({ topicIds: ids, count: 10, weakFirst: true }, p));
        })} />
        <Mode icon={<Heart />} color="#e85d75" title="Survival" text={`Three lives. Every mistake costs one. Your record: ${p.records.survival}.`} onClick={() => run(async () => start({ kind: 'survival', mode: 'survival', lives: 3, hints: false, title: 'Survival Mode' }, await pickQuestions({ topicIds: await topicIds(), count: 100, weakFirst: false }, p)))} />
        <Card className="p-5">
          <div className="w-10 h-10 rounded-[12px] flex items-center justify-center bg-tests/15 text-tests">
            <Timer />
          </div>
          <h3 className="font-bold mt-3">Timed Challenge</h3>
          <p className="text-sm text-mute mt-1">As many as possible before the clock stops. Best: {p.records.timed[time] || 0}.</p>
          <div className="flex items-center gap-2 mt-3">
            <Segmented value={time} onChange={setTime} options={[60, 90, 180].map((n) => ({ value: n, label: `${n}s` }))} />
          </div>
          <Button className="mt-3 w-full" variant="outline" disabled={busy} data-testid="start-timed" onClick={() => run(async () => start({ kind: 'timed', mode: 'timed', timeLimitSec: time, hints: false, title: `Timed Challenge · ${time}s` }, await pickQuestions({ topicIds: await topicIds(), count: 80, types: ['multiple_choice', 'click_option', 'correct_incorrect', 'context_detective', 'odd_one_out'] }, p)))}>
            Start
          </Button>
        </Card>
        <Mode icon={<GraduationCap />} color="#0eaa83" title="Exam Mode" text="Timed tests without hints. Review answers at the end." onClick={() => nav('/tests')} />
        <Mode icon={<SlidersHorizontal />} color="#778196" title="Custom Practice" text="Choose level, topics, exercise types, time limit, difficulty, hints and the grammar / vocabulary ratio." onClick={() => nav('/custom')} />
      </div>
    </div>
  );
}

function isGrammar(id: string) {
  // grammar subtopic ids never collide with vocab topic ids (vocab ids start with "v-")
  return !id.startsWith('v-');
}

function Mode({ icon, color, title, text, onClick }: { icon: React.ReactNode; color: string; title: string; text: string; onClick: () => void }) {
  return (
    <Card className="p-5" onClick={onClick}>
      <div className="w-10 h-10 rounded-[12px] flex items-center justify-center" style={{ background: color + '22', color }}>
        {icon}
      </div>
      <h3 className="font-bold mt-3">{title}</h3>
      <p className="text-sm text-mute mt-1">{text}</p>
    </Card>
  );
}
