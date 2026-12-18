import { useState } from 'react';
import { Link } from 'react-router-dom';
import { index } from '../lib/content';
import { useProfile } from '../store/useStore';
import { status } from '../lib/srs';
import { PageHeader, Segmented, LevelBadge, ProgressBar } from '../components/ui';
import { CategoryArt } from '../components/Art';

export default function Vocabulary() {
  const p = useProfile();
  const [kind, setKind] = useState<'all' | 'topic' | 'special'>('all');
  const groups = index.vocabulary.filter((g) => {
    const special = g.topics.some((t) => t.kind !== 'topic');
    return kind === 'all' || (kind === 'special' ? special : !special);
  });
  return (
    <div>
      <PageHeader title="Vocabulary" subtitle={`${index.totals.words.toLocaleString('en')} words and expressions in ${index.totals.vocabTopics} topics · ${index.totals.vocabItems.toLocaleString('en')} exercises.`} />
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: 'all', label: 'Everything' },
          { value: 'topic', label: 'Topics' },
          { value: 'special', label: 'Phrasal verbs, collocations & more' },
        ]}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
        {groups.map((g) => {
          const words = g.topics.reduce((n, t) => n + (t.counts.words || 0), 0);
          const learned = Object.entries(p.srs).filter(([k, r]) => g.topics.some((t) => k.startsWith(t.id + '__')) && r.box >= 2).length;
          return (
            <section key={g.id} className="card p-5">
              <div className="flex items-start gap-4">
                <CategoryArt id={g.id} color="#0eaa83" size={58} />
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-extrabold">{g.title}</h2>
                  <p className="text-sm text-mute">{g.blurb}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <ProgressBar value={words ? learned / words : 0} color="#0eaa83" height={6} className="max-w-40" />
                    <span className="text-xs text-mute">
                      {learned}/{words} words
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid gap-1.5">
                {g.topics.map((t) => {
                  const st = status(p.srs[t.id]);
                  return (
                    <Link key={t.id} to={`/vocabulary/${t.id}`} className="focus-ring flex items-center gap-3 px-3 py-2 rounded-[12px] hover:bg-soft transition" data-testid="vocab-topic-link">
                      <span className="flex-1 font-semibold text-[0.95rem]">{t.title}</span>
                      <span className="text-xs text-mute">
                        {t.counts.words} words{st !== 'New' ? ` · ${st}` : ''}
                      </span>
                      <LevelBadge level={t.level} />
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
