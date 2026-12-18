import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, Toggle, cx } from '../components/ui';
import { TopicPicker } from '../components/TopicPicker';
import { pickQuestions } from '../lib/sessions';
import { useStart } from '../lib/useStart';
import { useProfile } from '../store/useStore';
import { TYPE_LABEL } from '../lib/variants';
import type { ExerciseType, Level } from '../types';

const TYPES = (Object.keys(TYPE_LABEL) as ExerciseType[]).filter((t) => t !== 'flashcard');

export default function Custom() {
  const p = useProfile();
  const start = useStart();
  const [topics, setTopics] = useState<string[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [types, setTypes] = useState<ExerciseType[]>([]);
  const [count, setCount] = useState(20);
  const [time, setTime] = useState(0);
  const [diff, setDiff] = useState<0 | 1 | 2 | 3>(0);
  const [hints, setHints] = useState(true);
  const [ratio, setRatio] = useState(60);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <div>
      <PageHeader title="Custom Practice" subtitle="Build exactly the session you need." />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5">
            <h3 className="font-bold mb-3">Topics <span className="text-mute font-normal text-sm">(none selected = all topics)</span></h3>
            <TopicPicker value={topics} onChange={setTopics} />
          </Card>
          <Card className="p-5">
            <h3 className="font-bold mb-3">Exercise types <span className="text-mute font-normal text-sm">(none selected = all)</span></h3>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button key={t} onClick={() => setTypes(toggle(types, t))} className={cx('px-3 py-1.5 rounded-[10px] border text-sm font-medium', types.includes(t) ? 'bg-primary text-white border-primary' : 'border-line bg-card hover:border-primary/50')}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </Card>
        </div>
        <Card className="p-5 space-y-5 h-fit lg:sticky lg:top-20">
          <div>
            <div className="text-sm font-semibold mb-2">Level</div>
            <div className="flex flex-wrap gap-2">
              {(['B1', 'B1+', 'B2', 'B2+'] as Level[]).map((l) => (
                <button key={l} onClick={() => setLevels(toggle(levels, l))} className={cx('px-3 py-1.5 rounded-[10px] border text-sm font-semibold', levels.includes(l) ? 'bg-primary text-white border-primary' : 'border-line')}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Questions</div>
            <Segmented value={count} onChange={setCount} options={[10, 20, 30, 50].map((n) => ({ value: n, label: n }))} />
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Time limit</div>
            <Segmented value={time} onChange={setTime} options={[{ value: 0, label: 'None' }, { value: 300, label: '5 min' }, { value: 600, label: '10 min' }, { value: 1200, label: '20 min' }]} />
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">Difficulty</div>
            <Segmented value={diff} onChange={setDiff} options={[{ value: 0, label: 'Any' }, { value: 1, label: 'Easy' }, { value: 2, label: 'Medium' }, { value: 3, label: 'Hard' }]} />
          </div>
          <div>
            <div className="text-sm font-semibold mb-2">
              Grammar / Vocabulary: {ratio}% / {100 - ratio}%
            </div>
            <input type="range" min={0} max={100} step={10} value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="w-full accent-[#635bff]" aria-label="Grammar ratio" />
          </div>
          <Toggle checked={hints} onChange={setHints} label="Allow hints" />
          <Button
            className="w-full"
            size="lg"
            disabled={busy}
            data-testid="start-custom"
            onClick={async () => {
              setBusy(true);
              setMsg('');
              const qs = await pickQuestions({ topicIds: topics, count, types, levels, difficulty: diff ? [diff] : undefined, grammarRatio: ratio / 100, weakFirst: true }, p);
              setBusy(false);
              if (!qs.length) return setMsg('No questions match these settings. Try fewer filters.');
              if (qs.length < count) setMsg(`Only ${qs.length} questions matched.`);
              start({ kind: 'custom', title: 'Custom Practice', hints, timeLimitSec: time || undefined, topicIds: topics }, qs);
            }}
          >
            <SlidersHorizontal size={18} /> Start
          </Button>
          {msg && <p className="text-sm text-bad">{msg}</p>}
        </Card>
      </div>
    </div>
  );
}
