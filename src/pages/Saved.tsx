import { useEffect, useState } from 'react';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { PageHeader, Card, Button, Empty } from '../components/ui';
import { useProfile, useStore } from '../store/useStore';
import { resolveMany } from '../lib/content';
import { useStart } from '../lib/useStart';
import { TYPE_LABEL } from '../lib/variants';
import { expectedText } from '../lib/grade';
import type { Question } from '../types';

export default function Saved() {
  const p = useProfile();
  const toggle = useStore((s) => s.toggleBookmark);
  const start = useStart();
  const [qs, setQs] = useState<Question[] | null>(null);
  useEffect(() => {
    resolveMany(p.bookmarks, p.custom).then(setQs);
  }, [p.bookmarks, p.custom]);
  return (
    <div>
      <PageHeader
        title="Saved Exercises"
        subtitle="Questions you bookmarked during practice."
        right={
          qs && qs.length > 0 && (
            <Button onClick={() => start({ kind: 'saved', title: 'Saved exercises' }, qs)} data-testid="practise-saved">
              <Play size={16} /> Practise all ({qs.length})
            </Button>
          )
        }
      />
      {!qs ? (
        <p className="text-mute">Loading…</p>
      ) : qs.length === 0 ? (
        <Card>
          <Empty icon={<Bookmark />} title="Nothing saved yet" text="Use the bookmark button under any question to save it here." />
        </Card>
      ) : (
        <div className="space-y-2">
          {qs.map((q) => (
            <Card key={q.id} className="p-4 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-medium">{q.title || q.original || q.question}</div>
                <div className="text-xs text-mute mt-0.5">
                  {q.topic} · {TYPE_LABEL[q.type]} · answer: <span className="text-good">{expectedText(q)}</span>
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => start({ kind: 'saved', title: q.topic }, [q])}>
                <Play size={14} />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => toggle(q.id)} aria-label="Remove bookmark">
                <Trash2 size={14} />
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
