import { create } from 'zustand';
import type { ExerciseType, Level, Question } from '../types';
import { allGrammarSubtopics, allVocabTopics, expandAll, loadTopics, resolveMany, index } from './content';
import { rng, shuffle, todayKey, hashString } from './random';
import { weakness } from './srs';
import type { Profile } from '../store/useStore';

export type Mode = 'practice' | 'exam' | 'survival' | 'timed' | 'endless' | 'teacher';

export interface SessionConfig {
  mode: Mode;
  kind: string; // quick, mixed, daily, topic-practice, test, mistakes, custom...
  title: string;
  subtitle?: string;
  hints: boolean;
  timeLimitSec?: number; // whole session
  lives?: number;
  autoCheck: boolean;
  showAnswers: boolean;
  fontScale?: number;
  topicIds: string[];
  testId?: string;
  endless?: PickOptions;
  returnTo?: string;
}

export interface ActiveSession {
  config: SessionConfig;
  questions: Question[];
  startedAt: number;
}

export const useSession = create<{ active: ActiveSession | null; start: (s: ActiveSession) => void; clear: () => void }>((set) => ({
  active: (() => {
    try {
      const raw = sessionStorage.getItem('el-session');
      return raw ? (JSON.parse(raw) as ActiveSession) : null;
    } catch {
      return null;
    }
  })(),
  start: (s) => {
    try {
      sessionStorage.setItem('el-session', JSON.stringify(s));
    } catch {
      /* storage full: session still runs in memory */
    }
    set({ active: s });
  },
  clear: () => {
    sessionStorage.removeItem('el-session');
    set({ active: null });
  },
}));

export const defaultConfig = (over: Partial<SessionConfig>): SessionConfig => ({
  mode: 'practice',
  kind: 'practice',
  title: 'Practice',
  hints: true,
  autoCheck: true,
  showAnswers: true,
  topicIds: [],
  ...over,
});

export interface PickOptions {
  topicIds?: string[];
  count: number;
  types?: ExerciseType[];
  levels?: Level[];
  difficulty?: (1 | 2 | 3)[];
  grammarRatio?: number; // 0..1, only when both categories present
  weakFirst?: boolean;
  seed?: string;
  excludeFlashcards?: boolean;
}

/** Order so that the same source item never appears twice in a row. */
export function spread(qs: Question[]): Question[] {
  const out: Question[] = [];
  const rest = qs.slice();
  while (rest.length) {
    const prev = out[out.length - 1];
    let i = rest.findIndex((q) => !prev || (q.sourceId !== prev.sourceId && q.wordId !== prev.wordId));
    if (i < 0) i = 0;
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

export async function pickQuestions(opts: PickOptions, profile?: Profile): Promise<Question[]> {
  const ids = opts.topicIds?.length ? opts.topicIds : [...allGrammarSubtopics().map((s) => s.id), ...allVocabTopics().map((t) => t.id)];
  const chunks = await loadTopics(ids);
  let pool = expandAll(chunks.flatMap((c) => c.questions)).filter((q) => q.type !== 'flashcard');
  if (profile?.custom.length) pool.push(...profile.custom.filter((q) => !opts.topicIds?.length || opts.topicIds.includes(q.topicId)));
  if (opts.types?.length) pool = pool.filter((q) => opts.types!.includes(q.type));
  if (opts.levels?.length) pool = pool.filter((q) => opts.levels!.includes(q.level));
  if (opts.difficulty?.length) pool = pool.filter((q) => opts.difficulty!.includes(q.difficulty));
  const r = opts.seed ? rng(opts.seed) : Math.random;
  // one variant per source item per session
  const bySource = new Map<string, Question[]>();
  for (const q of pool) bySource.set(q.sourceId, [...(bySource.get(q.sourceId) || []), q]);
  const candidates = Array.from(bySource.values()).map((vs) => vs[Math.floor(r() * vs.length)]);
  const weight = (q: Question) => {
    if (!profile || !opts.weakFirst) return 1;
    const unit = profile.srs[q.wordId || q.topicId];
    const item = profile.srs['q:' + q.sourceId];
    return weakness(unit) * 0.6 + weakness(item) * 0.8;
  };
  const scored = candidates.map((q) => ({ q, k: Math.pow(r(), 1 / weight(q)) })).sort((a, b) => b.k - a.k);
  let chosen: Question[];
  if (opts.grammarRatio !== undefined) {
    const g = scored.filter((x) => x.q.category === 'grammar');
    const v = scored.filter((x) => x.q.category === 'vocabulary');
    const ng = Math.round(opts.count * opts.grammarRatio);
    chosen = [...g.slice(0, ng), ...v.slice(0, opts.count - ng)].map((x) => x.q);
    if (chosen.length < opts.count) chosen.push(...scored.map((x) => x.q).filter((q) => !chosen.includes(q)).slice(0, opts.count - chosen.length));
  } else chosen = scored.slice(0, opts.count).map((x) => x.q);
  return spread(opts.seed ? shuffle(chosen, opts.seed) : shuffle(chosen));
}

export async function dailyChallenge(): Promise<Question[]> {
  const key = todayKey();
  const g = allGrammarSubtopics();
  const v = allVocabTopics();
  const r = rng('daily' + key);
  const topics = new Set<string>();
  while (topics.size < Math.min(8, g.length) && g.length) topics.add(g[Math.floor(r() * g.length)].id);
  for (let i = 0; i < 4 && v.length; i++) topics.add(v[Math.floor(r() * v.length)].id);
  return pickQuestions({ topicIds: Array.from(topics), count: 15, seed: 'daily' + key });
}

export async function mistakesQuestions(profile: Profile, limit = 30): Promise<Question[]> {
  const recs = Object.values(profile.mistakes).sort((a, b) => b.count - a.count || b.at - a.at);
  return spread(await resolveMany(recs.slice(0, limit).map((m) => m.qid), profile.custom));
}

export async function testQuestions(testId: string, profile: Profile): Promise<Question[]> {
  const t = index.tests.find((x) => x.id === testId);
  if (!t) return [];
  const qs = await resolveMany(t.questionIds, profile.custom);
  // play a stable but varied mechanic per item
  return qs.map((q) => {
    const types = expandAll([q]);
    return types[hashString(q.sourceId + testId) % types.length];
  });
}
