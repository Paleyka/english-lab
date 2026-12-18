import type { Profile } from '../store/useStore';
import { status, isDue, type SrsStatus } from './srs';
import { allGrammarSubtopics, allVocabTopics, topicMeta } from './content';
import { todayKey } from './random';

export interface TopicStat {
  topicId: string;
  a: number;
  c: number;
  first: number;
  hinted: number;
  last: number;
}

export function topicStats(p: Profile): Map<string, TopicStat> {
  const m = new Map<string, TopicStat>();
  for (const at of p.attempts) {
    const s = m.get(at.topicId) || { topicId: at.topicId, a: 0, c: 0, first: 0, hinted: 0, last: 0 };
    s.a++;
    if (at.correct) s.c++;
    if (at.correct && at.firstTry && !at.hinted) s.first++;
    if (at.hinted) s.hinted++;
    s.last = Math.max(s.last, at.t);
    m.set(at.topicId, s);
  }
  return m;
}

export function weakestTopics(p: Profile, n = 5) {
  return Array.from(topicStats(p).values())
    .filter((s) => s.a >= 4)
    .map((s) => ({ ...s, acc: s.c / s.a, meta: topicMeta(s.topicId) }))
    .filter((s) => s.meta && s.acc < 0.85)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, n);
}

export function statusCounts(p: Profile, ids: string[]): Record<SrsStatus, number> {
  const out: Record<SrsStatus, number> = { New: 0, Learning: 0, Practising: 0, Familiar: 0, Mastered: 0, 'Needs Review': 0 };
  for (const id of ids) out[status(p.srs[id])]++;
  return out;
}

export function grammarProgress(p: Profile) {
  const ids = allGrammarSubtopics().map((s) => s.id);
  const c = statusCounts(p, ids);
  const started = ids.length - c.New;
  return { total: ids.length, started, counts: c, score: ids.length ? (c.Familiar + c.Mastered + 0.5 * c.Practising + 0.25 * (c.Learning + c['Needs Review'])) / ids.length : 0 };
}

export function wordUnits(p: Profile) {
  return Object.keys(p.srs).filter((k) => k.includes('__') && !k.startsWith('q:'));
}

export function vocabProgress(p: Profile, totalWords: number) {
  const ids = wordUnits(p);
  const c = statusCounts(p, ids);
  const learned = c.Practising + c.Familiar + c.Mastered;
  return { total: totalWords, seen: ids.length, learned, counts: c, score: totalWords ? learned / totalWords : 0 };
}

export function dueWords(p: Profile) {
  const now = Date.now();
  return wordUnits(p).filter((k) => isDue(p.srs[k], now) || status(p.srs[k], now) === 'Needs Review');
}

export function dueTopics(p: Profile) {
  const now = Date.now();
  const all = [...allGrammarSubtopics().map((s) => s.id), ...allVocabTopics().map((t) => t.id)];
  return all.filter((id) => isDue(p.srs[id], now) || status(p.srs[id], now) === 'Needs Review');
}

export function today(p: Profile) {
  return p.days[todayKey()] || { answered: 0, correct: 0, seconds: 0 };
}

export function totals(p: Profile) {
  const days = Object.values(p.days);
  const answered = days.reduce((n, d) => n + d.answered, 0);
  const correct = days.reduce((n, d) => n + d.correct, 0);
  const seconds = days.reduce((n, d) => n + d.seconds, 0);
  const first = p.attempts.filter((a) => a.correct && a.firstTry && !a.hinted).length;
  const afterHelp = p.attempts.filter((a) => a.correct && (!a.firstTry || a.hinted)).length;
  const timed = p.attempts.filter((a) => a.ms > 0 && a.ms < 180000);
  const avgMs = timed.length ? timed.reduce((n, a) => n + a.ms, 0) / timed.length : 0;
  return { answered, correct, seconds, first, afterHelp, avgMs, acc: answered ? correct / answered : 0 };
}

export function recommended(p: Profile, n = 4) {
  const ts = topicStats(p);
  const levelOrder = ['B1', 'B1+', 'B2', 'B2+'];
  const fresh = allGrammarSubtopics()
    .filter((s) => !ts.has(s.id))
    .sort((a, b) => levelOrder.indexOf(a.level) - levelOrder.indexOf(b.level));
  const vocab = allVocabTopics().filter((t) => !ts.has(t.id));
  const out = [] as { id: string; title: string; cat: 'grammar' | 'vocabulary'; level: string; reason: string }[];
  for (const s of fresh.slice(0, n - 1)) out.push({ id: s.id, title: s.title, cat: 'grammar', level: s.level, reason: 'Not started yet' });
  if (vocab[0]) out.push({ id: vocab[0].id, title: vocab[0].title, cat: 'vocabulary', level: vocab[0].level, reason: 'New vocabulary' });
  return out;
}

export function topicStatus(p: Profile, topicId: string): SrsStatus {
  return status(p.srs[topicId]);
}

export const STATUS_COLOR: Record<SrsStatus, string> = {
  New: '#a3abbd',
  Learning: '#f59e42',
  Practising: '#2b9fd9',
  Familiar: '#635bff',
  Mastered: '#19b77a',
  'Needs Review': '#e85d75',
};
