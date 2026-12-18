import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader, Card, LevelBadge, Empty } from '../components/ui';
import { searchIndex, allWords } from '../lib/content';
import { WordDetails } from '../components/WordCard';
import type { Word } from '../types';

export default function Search() {
  const [sp] = useSearchParams();
  const q = sp.get('q') || '';
  const res = searchIndex(q);
  const [words, setWords] = useState<Word[] | null>(null);
  useEffect(() => {
    setWords(null);
    const s = q.trim().toLowerCase();
    if (!s) return setWords([]);
    allWords().then((all) => setWords(all.filter((w) => w.word.toLowerCase().includes(s) || w.def.toLowerCase().includes(s) || w.ru.toLowerCase().includes(s)).slice(0, 40)));
  }, [q]);
  const nothing = !res.grammar.length && !res.vocab.length && words && !words.length;
  return (
    <div>
      <PageHeader title={`Search: “${q}”`} />
      {nothing && (
        <Card>
          <Empty title="Nothing found" text="Try a shorter word, a grammar term (e.g. “perfect”, “passive”) or a vocabulary topic." />
        </Card>
      )}
      {res.grammar.length > 0 && (
        <section className="mb-8">
          <h2 className="font-bold mb-3">Grammar</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {res.grammar.map((t) => (
              <Link key={t.id} to={`/grammar/${t.id}`} className="card card-hover p-4 flex items-center gap-3" data-testid="search-result">
                <div className="flex-1">
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-xs text-mute">{t.parent}</div>
                </div>
                <LevelBadge level={t.level} />
              </Link>
            ))}
          </div>
        </section>
      )}
      {res.vocab.length > 0 && (
        <section className="mb-8">
          <h2 className="font-bold mb-3">Vocabulary topics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {res.vocab.map((t) => (
              <Link key={t.id} to={`/vocabulary/${t.id}`} className="card card-hover p-4 flex items-center gap-3" data-testid="search-result">
                <div className="flex-1">
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-xs text-mute">{t.parent}</div>
                </div>
                <LevelBadge level={t.level} />
              </Link>
            ))}
          </div>
        </section>
      )}
      {words && words.length > 0 && (
        <section>
          <h2 className="font-bold mb-3">Words</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {words.map((w) => (
              <Card key={w.id} className="p-5">
                <WordDetails w={w} compact />
                <Link to={`/vocabulary/${w.topicId}`} className="text-xs text-vocab font-semibold mt-2 inline-block">
                  Open topic →
                </Link>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
