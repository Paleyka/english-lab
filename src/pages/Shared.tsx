import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarClock, Play, Save, ClipboardList } from 'lucide-react';
import { decodeShare, type SharePayload } from '../lib/share';
import { resolveMany } from '../lib/content';
import { useStart } from '../lib/useStart';
import { useStore } from '../store/useStore';
import { Card, Button, Empty } from '../components/ui';
import { uid } from '../lib/random';
import type { Question } from '../types';

export default function Shared() {
  const [sp] = useSearchParams();
  const [data, setData] = useState<SharePayload | null>(null);
  const [qs, setQs] = useState<Question[] | null>(null);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const start = useStart();
  const update = useStore((s) => s.update);
  useEffect(() => {
    const d = sp.get('d');
    if (!d) return setErr('This link is empty.');
    decodeShare(d)
      .then(async (payload) => {
        setData(payload);
        setQs(await resolveMany(payload.ids, payload.custom || []));
      })
      .catch(() => setErr('This link is damaged or incomplete.'));
  }, [sp]);
  if (err) return <Card><Empty title="Cannot open this set" text={err} /></Card>;
  if (!data || !qs) return <p className="text-mute">Opening…</p>;
  return (
    <div className="max-w-xl mx-auto">
      <Card className="p-7 text-center">
        <ClipboardList className="mx-auto text-primary" size={32} />
        <div className="text-xs font-bold uppercase text-mute mt-3">{data.homework ? 'Homework' : 'Shared exercise set'}</div>
        <h1 className="text-2xl font-extrabold mt-1">{data.name}</h1>
        <p className="text-mute mt-1">{qs.length} questions</p>
        {data.homework?.due && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-tests">
            <CalendarClock size={15} /> Due {new Date(data.homework.due).toLocaleDateString('en-GB', { dateStyle: 'long' })}
          </p>
        )}
        {data.homework?.note && <p className="mt-3 text-sm rounded-[12px] bg-soft p-3">{data.homework.note}</p>}
        <div className="flex justify-center gap-2 mt-6">
          <Button onClick={() => start({ kind: data.homework ? 'homework' : 'shared', title: data.name, returnTo: '/' }, qs)} data-testid="start-shared">
            <Play size={16} /> Start
          </Button>
          <Button
            variant="outline"
            disabled={saved}
            onClick={() => {
              update((pp) => {
                pp.collections.unshift({ id: uid('c'), name: data.name, createdAt: Date.now(), questionIds: data.ids, homework: data.homework });
                for (const c of data.custom || []) if (!pp.custom.some((x) => x.id === c.id)) pp.custom.push(c);
              });
              setSaved(true);
            }}
          >
            <Save size={16} /> {saved ? 'Saved to Teacher Mode' : 'Save to my sets'}
          </Button>
        </div>
        <p className="text-xs text-mute mt-5">Your answers are stored only in this browser. Show your result screen to your teacher, or export your progress in Settings.</p>
      </Card>
    </div>
  );
}
