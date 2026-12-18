import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Trash2, CheckCircle2 } from 'lucide-react';
import { PageHeader, Card, Button, Empty, Badge } from '../components/ui';
import { useProfile, useStore } from '../store/useStore';
import { topicMeta } from '../lib/content';
import { mistakesQuestions } from '../lib/sessions';
import { useStart } from '../lib/useStart';

export default function Mistakes() {
  const p = useProfile();
  const start = useStart();
  const resolve = useStore((s) => s.resolveMistake);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => Object.values(p.mistakes).sort((a, b) => b.count - a.count || b.at - a.at), [p.mistakes]);
  const byTopic = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of list) m.set(x.topicId, (m.get(x.topicId) || 0) + 1);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  }, [list]);
  return (
    <div>
      <PageHeader
        title="Mistakes Review"
        subtitle="Every question you answer incorrectly (or only with help) is saved here. Answer it correctly to remove it."
        right={
          list.length > 0 && (
            <Button
              disabled={busy}
              data-testid="review-mistakes"
              onClick={async () => {
                setBusy(true);
                const qs = await mistakesQuestions(p, 20);
                setBusy(false);
                start({ kind: 'mistakes', title: 'Mistakes Review' }, qs);
              }}
            >
              <RotateCcw size={16} /> Review {Math.min(20, list.length)} now
            </Button>
          )
        }
      />
      {list.length === 0 ? (
        <Card>
          <Empty icon={<CheckCircle2 />} title="No open mistakes" text="Great! Practise more topics — any mistakes will be collected here automatically." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-5 h-fit">
            <h3 className="font-bold mb-3">By topic</h3>
            <ul className="space-y-2">
              {byTopic.map(([t, n]) => {
                const meta = topicMeta(t);
                return (
                  <li key={t} className="flex items-center justify-between gap-2 text-sm">
                    <Link to={`/${meta?.cat}/${t}?tab=review`} className="hover:text-primary truncate">
                      {meta?.title || t}
                    </Link>
                    <Badge color="bad">{n}</Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-0 lg:col-span-2 overflow-hidden">
            <ul className="divide-y divide-line">
              {list.map((m) => {
                const meta = topicMeta(m.topicId);
                return (
                  <li key={m.qid} className="px-5 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm truncate">{meta?.title}</div>
                      <div className="text-xs text-mute truncate">
                        {m.given ? `Your answer: “${m.given}” · ` : ''}
                        {new Date(m.at).toLocaleDateString('en-GB')}
                      </div>
                    </div>
                    <Badge color={m.count > 1 ? 'bad' : 'mute'}>×{m.count}</Badge>
                    <button className="text-mute hover:text-bad p-1" onClick={() => resolve(m.qid)} aria-label="Remove from list" title="Remove">
                      <Trash2 size={15} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      )}
    </div>
  );
}
