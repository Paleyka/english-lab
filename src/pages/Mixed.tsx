import { useState } from 'react';
import { Shuffle } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, Toggle } from '../components/ui';
import { TopicPicker } from '../components/TopicPicker';
import { pickQuestions } from '../lib/sessions';
import { useStart } from '../lib/useStart';
import { useProfile } from '../store/useStore';

export default function Mixed() {
  const [topics, setTopics] = useState<string[]>([]);
  const [count, setCount] = useState(20);
  const [weak, setWeak] = useState(true);
  const [busy, setBusy] = useState(false);
  const p = useProfile();
  const start = useStart();
  return (
    <div>
      <PageHeader title="Mixed Practice" subtitle="Combine any grammar and vocabulary topics into one training session." />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold">Choose topics</h3>
            {topics.length > 0 && (
              <button className="text-sm text-mute hover:text-ink" onClick={() => setTopics([])}>
                Clear ({topics.length})
              </button>
            )}
          </div>
          <TopicPicker value={topics} onChange={setTopics} />
        </Card>
        <div>
          <Card className="p-5 lg:sticky lg:top-20 space-y-5">
            <div>
              <div className="text-sm font-semibold mb-2">Number of questions</div>
              <Segmented value={count} onChange={setCount} options={[10, 20, 30, 50].map((n) => ({ value: n, label: n }))} />
            </div>
            <Toggle checked={weak} onChange={setWeak} label="Prioritise my weak areas" />
            <Button
              className="w-full"
              size="lg"
              disabled={!topics.length || busy}
              data-testid="start-mixed"
              onClick={async () => {
                setBusy(true);
                const qs = await pickQuestions({ topicIds: topics, count, weakFirst: weak }, p);
                setBusy(false);
                start({ kind: 'mixed', title: `Mixed Practice · ${topics.length} topic${topics.length > 1 ? 's' : ''}`, topicIds: topics }, qs);
              }}
            >
              <Shuffle size={18} /> Start mixed session
            </Button>
            {!topics.length && <p className="text-xs text-mute">Select at least one topic.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}
