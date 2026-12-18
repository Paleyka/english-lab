import { useState } from 'react';
import { ClipboardCheck, Clock, ListChecks } from 'lucide-react';
import { PageHeader, Card, Button, Segmented, Badge, LevelBadge } from '../components/ui';
import { index } from '../lib/content';
import { useProfile } from '../store/useStore';
import { testQuestions } from '../lib/sessions';
import { useStart } from '../lib/useStart';

export default function Tests() {
  const p = useProfile();
  const start = useStart();
  const [cat, setCat] = useState<'all' | 'grammar' | 'vocabulary' | 'mixed'>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const tests = index.tests.filter((t) => cat === 'all' || t.category === cat);
  const history = p.sessions.filter((s) => s.testId || s.kind === 'test');
  return (
    <div>
      <PageHeader title="Tests" subtitle={`${index.tests.length} full tests in exam mode: timer, no hints, free navigation and a detailed review at the end.`} />
      <Segmented
        value={cat}
        onChange={setCat}
        options={[
          { value: 'all', label: 'All' },
          { value: 'grammar', label: 'Grammar' },
          { value: 'vocabulary', label: 'Vocabulary' },
          { value: 'mixed', label: 'Mixed' },
        ]}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-5">
        {tests.map((t) => {
          const last = p.sessions.find((s) => s.testId === t.id);
          return (
            <Card key={t.id} className="p-5 flex flex-col">
              <div className="flex items-center justify-between">
                <ClipboardCheck size={18} className="text-tests" />
                {last ? <Badge color={last.correct / last.total >= 0.7 ? 'good' : 'bad'}>Best {Math.round((Math.max(...p.sessions.filter((s) => s.testId === t.id).map((s) => s.correct / s.total)) || 0) * 100)}%</Badge> : <LevelBadge level={t.level} />}
              </div>
              <h3 className="font-bold mt-2">{t.title}</h3>
              <p className="text-sm text-mute mt-1 flex-1">{t.description}</p>
              <div className="flex items-center gap-4 text-xs text-mute mt-3">
                <span className="flex items-center gap-1">
                  <ListChecks size={13} /> {t.questionIds.length} questions
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={13} /> {t.minutes} min
                </span>
              </div>
              <Button
                className="mt-4"
                variant="outline"
                disabled={!!busy}
                data-testid="start-test"
                onClick={async () => {
                  setBusy(t.id);
                  const qs = await testQuestions(t.id, p);
                  setBusy(null);
                  start({ kind: 'test', mode: 'exam', hints: false, timeLimitSec: t.minutes * 60, title: t.title, testId: t.id }, qs);
                }}
              >
                {busy === t.id ? 'Loading…' : 'Start test'}
              </Button>
            </Card>
          );
        })}
      </div>
      <h2 className="text-lg font-bold mt-10 mb-3">Test history</h2>
      {history.length === 0 ? (
        <p className="text-sm text-mute">You haven’t finished a test yet.</p>
      ) : (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-soft">
              <tr>
                <th className="text-left px-4 py-2.5">Test</th>
                <th className="text-left px-4 py-2.5">Date</th>
                <th className="text-right px-4 py-2.5">Score</th>
                <th className="text-right px-4 py-2.5">Time</th>
              </tr>
            </thead>
            <tbody>
              {history.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="px-4 py-2.5 font-medium">{s.title}</td>
                  <td className="px-4 py-2.5 text-mute">{new Date(s.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="px-4 py-2.5 text-right font-bold" style={{ color: s.correct / s.total >= 0.7 ? '#19b77a' : '#e85d75' }}>
                    {s.correct}/{s.total} ({Math.round((s.correct / s.total) * 100)}%)
                  </td>
                  <td className="px-4 py-2.5 text-right text-mute">{Math.round(s.ms / 60000)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
