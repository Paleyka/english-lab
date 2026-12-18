import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { index } from '../lib/content';
import { useProfile } from '../store/useStore';
import { status } from '../lib/srs';
import { STATUS_COLOR, topicStats } from '../lib/stats';
import { PageHeader, Segmented, LevelBadge, ProgressBar } from '../components/ui';
import { CategoryArt } from '../components/Art';
import type { Level } from '../types';

export default function Grammar() {
  const p = useProfile();
  const [level, setLevel] = useState<'all' | Level>('all');
  const [q, setQ] = useState('');
  const ts = topicStats(p);
  const totalItems = index.totals.grammarItems;
  return (
    <div>
      <PageHeader title="Grammar" subtitle={`${index.totals.grammarSubtopics} subtopics in ${index.grammar.length} categories · ${totalItems.toLocaleString('en')} authored items, ${index.totals.grammarPlayable.toLocaleString('en')} playable exercises.`} />
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center mb-6">
        <Segmented
          value={level}
          onChange={setLevel}
          options={[
            { value: 'all', label: 'All levels' },
            { value: 'B1', label: 'B1' },
            { value: 'B1+', label: 'B1+' },
            { value: 'B2', label: 'B2' },
            { value: 'B2+', label: 'B2+ Challenge' },
          ]}
        />
        <div className="relative sm:ml-auto sm:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="input w-full pl-9 py-2 text-sm" placeholder="Filter subtopics…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>
      <div className="space-y-6">
        {index.grammar.map((c) => {
          const subs = c.subtopics.filter((s) => (level === 'all' || s.level === level) && (!q || s.title.toLowerCase().includes(q.toLowerCase())));
          if (!subs.length) return null;
          const done = c.subtopics.filter((s) => ['Familiar', 'Mastered'].includes(status(p.srs[s.id]))).length;
          return (
            <section key={c.id} className="card p-5 sm:p-6">
              <div className="flex items-start gap-4 mb-4">
                <CategoryArt id={c.id} color="#635bff" size={64} />
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-extrabold">{c.title}</h2>
                  <p className="text-sm text-mute">{c.blurb}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <ProgressBar value={done / c.subtopics.length} className="max-w-48" height={6} />
                    <span className="text-xs text-mute">
                      {done}/{c.subtopics.length} confident
                    </span>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {subs.map((s) => {
                  const st = status(p.srs[s.id]);
                  const stat = ts.get(s.id);
                  return (
                    <Link key={s.id} to={`/grammar/${s.id}`} className="focus-ring group flex items-center gap-3 p-3 rounded-[14px] border border-line hover:border-primary/40 hover:bg-soft/50 transition" data-testid="subtopic-link">
                      <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ background: STATUS_COLOR[st] }} title={st} />
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate group-hover:text-primary">{s.title}</div>
                        <div className="text-xs text-mute">
                          {s.counts.sourceItems} items · {st}
                          {stat ? ` · ${Math.round((stat.c / stat.a) * 100)}%` : ''}
                        </div>
                      </div>
                      <LevelBadge level={s.level} />
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
