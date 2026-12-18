import indexData from '../content/generated/index.json';
import type { ContentIndex, ExerciseType, GrammarSubtopic, Question, TopicChunk, VocabTopic, Word } from '../types';
import { canDerive, deriveVariant, TYPE_LABEL } from './variants';
import { shuffle } from './random';

export const index = indexData as unknown as ContentIndex;

const loaders = import.meta.glob<TopicChunk>('../content/generated/topics/*.json', { import: 'default' });
const cache = new Map<string, TopicChunk>();

export async function loadTopic(topicId: string): Promise<TopicChunk> {
  if (cache.has(topicId)) return cache.get(topicId)!;
  const key = `../content/generated/topics/${topicId}.json`;
  const loader = loaders[key];
  if (!loader) return { topicId, questions: [] };
  const chunk = await loader();
  cache.set(topicId, chunk);
  return chunk;
}

export async function loadTopics(ids: string[]): Promise<TopicChunk[]> {
  return Promise.all(ids.map(loadTopic));
}

export function allGrammarSubtopics(): GrammarSubtopic[] {
  return index.grammar.flatMap((c) => c.subtopics);
}
export function allVocabTopics(): VocabTopic[] {
  return index.vocabulary.flatMap((g) => g.topics);
}
export function topicMeta(id: string): { title: string; level: string; cat: 'grammar' | 'vocabulary'; parent: string } | undefined {
  for (const c of index.grammar) for (const s of c.subtopics) if (s.id === id) return { title: s.title, level: s.level, cat: 'grammar', parent: c.title };
  for (const g of index.vocabulary) for (const t of g.topics) if (t.id === id) return { title: t.title, level: t.level, cat: 'vocabulary', parent: g.title };
  return undefined;
}

/** Resolve a (possibly variant) question id: "<sourceId>~<type>". */
export async function resolveQuestion(id: string, custom: Question[] = []): Promise<Question | undefined> {
  const c = custom.find((q) => q.id === id || q.sourceId === id.split('~')[0]);
  const [sid, type] = id.split('~');
  let base = c;
  if (!base) {
    const topicId = guessTopic(sid);
    if (!topicId) return undefined;
    const chunk = await loadTopic(topicId);
    base = chunk.questions.find((q) => q.sourceId === sid);
  }
  if (!base) return undefined;
  return type ? deriveVariant(base, type as ExerciseType) : base;
}

export async function resolveMany(ids: string[], custom: Question[] = []): Promise<Question[]> {
  const topics = Array.from(new Set(ids.map((i) => guessTopic(i.split('~')[0])).filter(Boolean) as string[]));
  await loadTopics(topics);
  const out: Question[] = [];
  for (const id of ids) {
    const q = await resolveQuestion(id, custom);
    if (q) out.push(q);
  }
  return out;
}

const topicIds = new Set<string>([...allGrammarSubtopics().map((s) => s.id), ...allVocabTopics().map((t) => t.id)]);

export function guessTopic(sourceId: string): string | undefined {
  // grammar: <topicId>_<kind>_<hash>; vocab: <topicId>__word:kind or <topicId>:match:n
  const vocab = sourceId.split('__')[0].split(':')[0];
  if (topicIds.has(vocab)) return vocab;
  const parts = sourceId.split('_');
  for (let i = parts.length - 1; i > 0; i--) {
    const cand = parts.slice(0, i).join('_');
    if (topicIds.has(cand)) return cand;
  }
  return undefined;
}

export interface PracticeSet {
  id: string;
  title: string;
  mechanic: string;
  questions: Question[];
}

/** Variants a source item can be played as, in preferred practice order. */
export function playableTypes(q: Question): ExerciseType[] {
  const t = new Set<ExerciseType>([q.type]);
  for (const v of q.variants || []) if (canDerive(q, v)) t.add(v);
  return Array.from(t);
}

/** Expand every source item into all its playable variants. */
export function expandAll(qs: Question[]): Question[] {
  return qs.flatMap((q) => playableTypes(q).map((t) => deriveVariant(q, t)));
}

const SET_PLAN: { title: string; types: ExerciseType[] }[] = [
  { title: 'Choose the correct form', types: ['multiple_choice'] },
  { title: 'Tap the right option', types: ['click_option'] },
  { title: 'Write the correct form', types: ['fill_gap'] },
  { title: 'Drag and drop', types: ['drag_drop'] },
  { title: 'Correct or incorrect?', types: ['correct_incorrect'] },
  { title: 'Find the mistake', types: ['find_mistake'] },
  { title: 'Rewrite and rebuild', types: ['transformation', 'sentence_builder'] },
  { title: 'In context', types: ['context_detective', 'dialogue', 'interactive_text', 'error_paragraph'] },
  { title: 'Analyse and sort', types: ['matching', 'meaning_difference', 'sorting', 'multi_select', 'odd_one_out'] },
];

const VOCAB_PLAN: { title: string; kinds: string[] }[] = [
  { title: 'Definition to word', kinds: ['def2word'] },
  { title: 'Words in context', kinds: ['ctx'] },
  { title: 'Complete the sentence', kinds: ['type'] },
  { title: 'Translation practice', kinds: ['translate'] },
  { title: 'Collocation builder', kinds: ['coll'] },
  { title: 'Synonyms and antonyms', kinds: ['syn', 'ant', 'synmatch'] },
  { title: 'Replace the highlighted word', kinds: ['replace'] },
  { title: 'Word ↔ definition matching', kinds: ['match', 'sortpos'] },
  { title: 'Spelling', kinds: ['spell'] },
  { title: 'Typical mistakes', kinds: ['mistake'] },
];

function chunk<T>(arr: T[], size: number): T[][] {
  if (arr.length <= size) return [arr];
  const n = Math.ceil(arr.length / size);
  const per = Math.ceil(arr.length / n);
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += per) out.push(arr.slice(i, i + per));
  return out;
}

export function buildPracticeSets(topicId: string, qs: Question[]): PracticeSet[] {
  const sets: PracticeSet[] = [];
  const isVocab = qs[0]?.category === 'vocabulary';
  if (isVocab) {
    const kindOf = (q: Question) => q.tags.find((t) => VOCAB_PLAN.some((p) => p.kinds.some((k) => t.startsWith(k)))) || q.tags[2];
    for (const plan of VOCAB_PLAN) {
      const pool = qs.filter((q) => q.type !== 'flashcard' && plan.kinds.some((k) => (kindOf(q) || '').startsWith(k)));
      chunk(shuffle(pool, topicId + plan.title), 12).forEach((part, i, all) => {
        if (part.length >= 3) sets.push({ id: `${plan.title}-${i}`, title: all.length > 1 ? `${plan.title} ${i + 1}` : plan.title, mechanic: plan.title, questions: part });
      });
    }
    const authored = qs.filter((q) => !q.wordId && !q.id.includes(':'));
    if (authored.length) {
      const expanded = expandAll(authored);
      chunk(shuffle(expanded, topicId + 'auth'), 12).forEach((part, i) => sets.push({ id: `auth-${i}`, title: `Natural English ${i + 1}`, mechanic: 'Mixed', questions: part }));
    }
    return sets;
  }
  const expanded = expandAll(qs.filter((q) => q.difficulty < 3 || q.type !== 'multiple_choice'));
  const used = new Set<string>();
  for (const plan of SET_PLAN) {
    const pool = expanded.filter((q) => plan.types.includes(q.type) && !used.has(q.id));
    pool.forEach((q) => used.add(q.id));
    chunk(shuffle(pool, topicId + plan.title), 12).forEach((part, i, all) => {
      if (part.length >= 2) sets.push({ id: `${plan.title}-${i}`, title: all.length > 1 ? `${plan.title} ${i + 1}` : plan.title, mechanic: plan.types.map((t) => TYPE_LABEL[t]).join(', '), questions: part });
    });
  }
  return sets;
}

/** Challenge = difficulty-3 items of this subtopic + contrasting items from sibling subtopics. */
export async function buildChallenge(topicId: string): Promise<Question[]> {
  const cat = index.grammar.find((c) => c.subtopics.some((s) => s.id === topicId));
  const own = (await loadTopic(topicId)).questions;
  const hard = own.filter((q) => q.difficulty === 3);
  let siblings: Question[] = [];
  if (cat) {
    const chunks = await loadTopics(cat.subtopics.filter((s) => s.id !== topicId).map((s) => s.id));
    siblings = chunks.flatMap((c) => c.questions).filter((q) => q.type === 'multiple_choice' || q.type === 'context_detective');
  }
  const pool = [...hard.map((q) => (q.base && q.type === 'multiple_choice' ? deriveVariant(q, 'fill_gap') : q)), ...shuffle(siblings, topicId).slice(0, Math.max(6, 14 - hard.length))];
  return shuffle(pool, topicId + 'ch' + new Date().toDateString()).slice(0, 15);
}

/** Final test: 20 questions, mixed mechanics. */
export async function buildTopicTest(topicId: string): Promise<Question[]> {
  const own = (await loadTopic(topicId)).questions.filter((q) => q.type !== 'flashcard');
  const types: ExerciseType[] = ['multiple_choice', 'fill_gap', 'find_mistake', 'correct_incorrect', 'click_option'];
  const out: Question[] = [];
  shuffle(own).forEach((q, i) => {
    const playable = playableTypes(q);
    const t = types[i % types.length];
    out.push(deriveVariant(q, playable.includes(t) ? t : q.type));
  });
  if (out.length < 20) {
    const cat = index.grammar.find((c) => c.subtopics.some((s) => s.id === topicId));
    const grp = index.vocabulary.find((g) => g.topics.some((t) => t.id === topicId));
    const sib = cat ? cat.subtopics.map((s) => s.id) : grp ? grp.topics.map((t) => t.id) : [];
    const more = (await loadTopics(sib.filter((s) => s !== topicId))).flatMap((c) => c.questions).filter((q) => q.type !== 'flashcard');
    out.push(...shuffle(more).slice(0, 20 - out.length));
  }
  return out.slice(0, 20);
}

export async function wordsOf(topicId: string): Promise<Word[]> {
  return (await loadTopic(topicId)).words || [];
}

export function searchIndex(q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return { grammar: [], vocab: [] };
  const grammar = index.grammar.flatMap((c) => c.subtopics.filter((t) => t.title.toLowerCase().includes(s) || c.title.toLowerCase().includes(s) || t.learn.summary.toLowerCase().includes(s)).map((t) => ({ ...t, parent: c.title })));
  const vocab = index.vocabulary.flatMap((g) => g.topics.filter((t) => t.title.toLowerCase().includes(s) || g.title.toLowerCase().includes(s)).map((t) => ({ ...t, parent: g.title })));
  return { grammar, vocab };
}

let allWordsCache: Word[] | null = null;
export async function allWords(): Promise<Word[]> {
  if (allWordsCache) return allWordsCache;
  const chunks = await loadTopics(allVocabTopics().map((t) => t.id));
  allWordsCache = chunks.flatMap((c) => c.words || []);
  return allWordsCache;
}

export async function allQuestions(filter?: (topicId: string) => boolean): Promise<Question[]> {
  const ids = [...allGrammarSubtopics().map((s) => s.id), ...allVocabTopics().map((t) => t.id)].filter((id) => !filter || filter(id));
  return (await loadTopics(ids)).flatMap((c) => c.questions);
}
