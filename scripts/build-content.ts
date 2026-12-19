// Compiles content-src/** into src/content/generated/** and writes CONTENT_REPORT.md.
// Usage: npx tsx scripts/build-content.ts   (exits 1 on validation errors)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { ContentIndex, ExerciseType, GrammarCategory, Question, TestDef, TopicChunk, TopicCounts, VocabGroup, Word } from '../src/types';
import type { GCat, GSub, ItemBank, VGroup } from '../content-src/dsl';
import { compileBank, parseWord, type Ctx } from './compile';
import { deriveVocab } from './vocab-derive';
import { validateQuestions, validateWords, type Issue } from './validate';
import { canDerive } from '../src/lib/variants';
import { shuffle } from '../src/lib/random';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'src/content/generated');
const TOPICS_OUT = path.join(OUT, 'topics');

async function loadDir<T>(dir: string): Promise<T[]> {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) return [];
  const files = fs.readdirSync(abs).filter((f) => f.endsWith('.ts')).sort();
  const mods: T[] = [];
  for (const f of files) {
    const mod = await import(pathToFileURL(path.join(abs, f)).href);
    mods.push(mod.default as T);
  }
  return mods;
}

function counts(qs: Question[], words?: Word[]): TopicCounts {
  const byType: Partial<Record<ExerciseType, number>> = {};
  let questions = 0;
  for (const q of qs) {
    const types = new Set<ExerciseType>([q.type, ...(q.variants || []).filter((t) => canDerive(q, t))]);
    for (const t of types) {
      byType[t] = (byType[t] || 0) + 1;
      questions++;
    }
  }
  return { sourceItems: qs.length, questions, words: words?.length, byType };
}

async function main() {
  const gcats = await loadDir<GCat>('content-src/grammar');
  // content-src/grammar-extra/*.ts: { subtopicId: ItemBank } — extra items merged into existing subtopics
  const extraIssues: Issue[] = [];
  const subsById = new Map(gcats.flatMap((c) => c.subs.map((s) => [s.id, s] as const)));
  for (const extra of await loadDir<Record<string, ItemBank>>('content-src/grammar-extra')) {
    for (const [id, bank] of Object.entries(extra)) {
      const sub = subsById.get(id) as (GSub & Record<string, unknown>) | undefined;
      if (!sub) {
        extraIssues.push({ level: 'error', id, msg: 'grammar-extra refers to an unknown subtopic' });
        continue;
      }
      for (const [k, v] of Object.entries(bank)) if (Array.isArray(v)) sub[k] = [...((sub[k] as unknown[]) || []), ...v];
    }
  }
  // files may extend an existing group (same id): merge their topics
  const vgroups: VGroup[] = [];
  for (const g of await loadDir<VGroup>('content-src/vocab')) {
    const existing = vgroups.find((x) => x.id === g.id);
    if (existing) existing.topics.push(...g.topics);
    else vgroups.push({ ...g, topics: [...g.topics] });
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(TOPICS_OUT, { recursive: true });

  const allQ: Question[] = [];
  const allWords: Word[] = [];
  const issues: Issue[] = [...extraIssues];
  const grammar: GrammarCategory[] = [];
  const vocabulary: VocabGroup[] = [];
  const chunks: TopicChunk[] = [];
  let discussionCount = 0;

  for (const c of gcats) {
    const gc: GrammarCategory = { id: c.id, title: c.title, blurb: c.blurb, subtopics: [] };
    for (const s of c.subs) {
      const ctx: Ctx = {
        category: 'grammar',
        topicId: s.id,
        topic: s.title,
        level: s.level,
        why: s.why || s.learn.summary,
        examples: s.learn.examples || [],
        discussion: s.discuss,
        tags: [c.id, s.id],
      };
      let qs: Question[] = [];
      try {
        qs = compileBank(ctx, s);
      } catch (e) {
        issues.push({ level: 'error', id: s.id, msg: (e as Error).message });
      }
      if (qs.length < 8) issues.push({ level: 'warning', id: s.id, msg: `only ${qs.length} source items` });
      discussionCount += s.discuss.length;
      chunks.push({ topicId: s.id, questions: qs });
      allQ.push(...qs);
      gc.subtopics.push({ id: s.id, title: s.title, level: s.level, categoryId: c.id, learn: s.learn, discussion: s.discuss, counts: counts(qs) });
    }
    grammar.push(gc);
  }

  // vocabulary: parse all words first so small topics can borrow distractors
  const parsedTopics = vgroups.flatMap((g) => g.topics.map((t) => ({ g, t, words: t.words.map((l) => parseWord(l, t.id)) })));
  const wordsByGroup = new Map<string, Word[]>();
  for (const p of parsedTopics) wordsByGroup.set(p.g.id, [...(wordsByGroup.get(p.g.id) || []), ...p.words]);

  for (const g of vgroups) {
    const vg: VocabGroup = { id: g.id, title: g.title, blurb: g.blurb, topics: [] };
    for (const t of g.topics) {
      const p = parsedTopics.find((x) => x.t === t)!;
      const words = p.words;
      const ctx: Ctx = {
        category: 'vocabulary',
        topicId: t.id,
        topic: t.title,
        level: t.level,
        why: t.blurb,
        examples: words.slice(0, 6).map((w) => w.examples[0]?.replace(/\*/g, '')),
        discussion: t.discuss,
        tags: [g.id, t.id],
      };
      let qs: Question[] = [];
      try {
        qs = [...deriveVocab(words, t.title, wordsByGroup.get(g.id) || [], t.discuss), ...compileBank(ctx, t)];
      } catch (e) {
        issues.push({ level: 'error', id: t.id, msg: (e as Error).message });
      }
      discussionCount += t.discuss.length;
      allWords.push(...words);
      allQ.push(...qs);
      chunks.push({ topicId: t.id, questions: qs, words });
      vg.topics.push({ id: t.id, title: t.title, groupId: g.id, kind: t.kind || 'topic', level: t.level, blurb: t.blurb, discussion: t.discuss, counts: counts(qs, words) });
    }
    vocabulary.push(vg);
  }

  issues.push(...validateQuestions(allQ), ...validateWords(allWords));

  // ---------- tests (fixed question lists, chosen to minimise overlap) ----------
  const tests: TestDef[] = [];
  const used = new Map<string, number>();
  const testable = (q: Question) => !['flashcard'].includes(q.type);
  const pick = (pool: Question[], n: number, seed: string) => {
    const ordered = shuffle(pool.filter(testable), seed).sort((a, b) => (used.get(a.sourceId) || 0) - (used.get(b.sourceId) || 0));
    const chosen = ordered.slice(0, n);
    for (const q of chosen) used.set(q.sourceId, (used.get(q.sourceId) || 0) + 1);
    return chosen.map((q) => q.sourceId);
  };
  const byTopic = new Map<string, Question[]>();
  for (const q of allQ) byTopic.set(q.topicId, [...(byTopic.get(q.topicId) || []), q]);

  for (const round of ['A', 'B']) {
    for (const c of grammar) {
      const pool = c.subtopics.flatMap((s) => byTopic.get(s.id) || []);
      if (pool.length < 25) continue;
      tests.push({ id: `test-${c.id}-${round}`, title: `${c.title} — Test ${round}`, category: 'grammar', level: 'Mixed', minutes: 25, questionIds: pick(pool, 20, c.id + round), description: `20 questions covering all ${c.subtopics.length} subtopics of ${c.title}.` });
    }
  }
  for (const lvl of ['B1', 'B1+', 'B2'] as const) {
    const pool = grammar.flatMap((c) => c.subtopics.filter((s) => s.level === lvl).flatMap((s) => byTopic.get(s.id) || []));
    if (pool.length >= 40) tests.push({ id: `test-grammar-${lvl}`, title: `Grammar Level Check ${lvl}`, category: 'grammar', level: lvl, minutes: 40, questionIds: pick(pool, 30, lvl), description: `30 grammar questions at ${lvl} level.` });
  }
  for (const g of vocabulary) {
    const pool = g.topics.flatMap((t) => byTopic.get(t.id) || []).filter((q) => q.type !== 'flashcard');
    if (pool.length >= 25) tests.push({ id: `test-vocab-${g.id}`, title: `${g.title} — Vocabulary Test`, category: 'vocabulary', level: 'Mixed', minutes: 20, questionIds: pick(pool, 20, g.id), description: `20 vocabulary questions from ${g.topics.length} topics.` });
  }
  let mixN = 1;
  while (tests.length < 50 && mixN <= 20) {
    const pool = allQ.filter(testable);
    tests.push({ id: `test-mixed-${mixN}`, title: `Mixed Progress Test ${mixN}`, category: 'mixed', level: 'Mixed', minutes: 30, questionIds: pick(pool, 25, 'mixed' + mixN), description: '25 grammar and vocabulary questions across the whole course.' });
    mixN++;
  }

  // ---------- write ----------
  for (const ch of chunks) fs.writeFileSync(path.join(TOPICS_OUT, `${ch.topicId}.json`), JSON.stringify(ch));
  const totalsByType: Record<string, number> = {};
  for (const ch of chunks) {
    const c = counts(ch.questions);
    for (const [k, v] of Object.entries(c.byType)) totalsByType[k] = (totalsByType[k] || 0) + (v || 0);
  }
  const gQ = allQ.filter((q) => q.category === 'grammar');
  const vQ = allQ.filter((q) => q.category === 'vocabulary');
  const index: ContentIndex = {
    version: new Date().toISOString(),
    grammar,
    vocabulary,
    tests,
    totals: {
      grammarSubtopics: grammar.reduce((n, c) => n + c.subtopics.length, 0),
      vocabTopics: vocabulary.reduce((n, g) => n + g.topics.length, 0),
      grammarItems: gQ.length,
      grammarPlayable: counts(gQ).questions,
      vocabItems: vQ.length,
      vocabPlayable: counts(vQ).questions,
      words: allWords.length,
      tests: tests.length,
      discussion: discussionCount,
      interactiveTexts: allQ.filter((q) => q.type === 'interactive_text').length,
    },
  };
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));

  writeReport(index, allQ, allWords, totalsByType, issues);

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  console.log(`Compiled ${allQ.length} items (${index.totals.grammarPlayable + index.totals.vocabPlayable} playable), ${allWords.length} words, ${tests.length} tests.`);
  console.log(`Validation: ${errors.length} errors, ${warnings.length} warnings.`);
  for (const e of errors.slice(0, 60)) console.log(`  ERROR ${e.id}: ${e.msg}`);
  if (process.argv.includes('--warnings')) for (const w of warnings) console.log(`  warn ${w.id}: ${w.msg}`);
  if (errors.length) process.exit(1);
}

function writeReport(index: ContentIndex, allQ: Question[], words: Word[], byType: Record<string, number>, issues: Issue[]) {
  const t = index.totals;
  const kinds = (k: string) => index.vocabulary.flatMap((g) => g.topics).filter((x) => x.kind === k);
  // unique entries (the same phrasal verb in two topics counts once)
  const wordsOf = (k: string) => new Set(words.filter((w) => kinds(k).some((t) => t.id === w.topicId)).map((w) => w.word.toLowerCase())).size;
  const typesUsed = Object.keys(byType).length + 1; // + timed challenge mode
  const row = (name: string, target: number, actual: number) => `| ${name} | ${target.toLocaleString('en')} | ${actual.toLocaleString('en')} | ${actual >= target ? '✅ 0' : `❌ ${(target - actual).toLocaleString('en')}`} |`;
  const lines: string[] = [];
  lines.push('# CONTENT_REPORT', '', `_Generated automatically by \`scripts/build-content.ts\` on ${index.version}. Do not edit by hand._`, '');
  lines.push('## How things are counted', '');
  lines.push('- **Authored items** — unique source items written by hand (one sentence/text/set). Two items never share the same text.');
  lines.push('- **Playable variants** — the same authored gap item can be played in several mechanics (multiple choice, tap-in-sentence, typing, drag & drop, correct/incorrect, find the mistake). Variants are listed separately and are **not** counted as unique items.');
  lines.push('- Vocabulary questions are generated per word and per mechanic from the word entries (definition, examples, collocations, synonyms, antonyms, translation, typical mistake).', '');
  lines.push('## Totals vs targets', '', '| Content | Target | Actual | Missing |', '|---|---:|---:|---:|');
  lines.push(row('Grammar subtopics', 150, t.grammarSubtopics));
  lines.push(row('Vocabulary topics (thematic)', 90, kinds('topic').length));
  lines.push(row('Grammar questions — authored items', 10000, t.grammarItems));
  lines.push(row('Grammar questions — playable variants', 10000, t.grammarPlayable));
  lines.push(row('Vocabulary questions (per word × mechanic + authored)', 8000, t.vocabItems));
  lines.push(row('Lexical units (all collections, unique per topic)', 3000, words.length));
  lines.push(row('Distinct words and expressions overall', 3000, new Set(words.map((w) => w.word.toLowerCase())).size));
  lines.push(row('Phrasal verbs', 300, wordsOf('phrasal')));
  lines.push(row('Collocations', 500, wordsOf('collocations')));
  lines.push(row('Interactive texts', 150, t.interactiveTexts));
  lines.push(row('Full tests', 50, t.tests));
  lines.push(row('Exercise mechanics (incl. Timed Challenge mode)', 18, typesUsed));
  lines.push(row('Discussion questions', 500, t.discussion));
  lines.push('');
  lines.push('## Exercises by mechanic (playable variants)', '', '| Mechanic | Count |', '|---|---:|');
  for (const [k, v] of Object.entries(byType).sort((a, b) => b[1] - a[1])) lines.push(`| ${k} | ${v} |`);
  lines.push('| timed_challenge (mode over any items) | — |', '');
  lines.push('## Grammar by subtopic', '', 'Minimum per subtopic in the brief: 6 practice exercises × 8–12 questions (≈ 60) + challenge + 20-question test.', '', '| Category | Subtopic | Level | Authored items | Playable | Missing to 60 authored |', '|---|---|---|---:|---:|---:|');
  for (const c of index.grammar) for (const s of c.subtopics) lines.push(`| ${c.title} | ${s.title} | ${s.level} | ${s.counts.sourceItems} | ${s.counts.questions} | ${Math.max(0, 60 - s.counts.sourceItems)} |`);
  lines.push('', '## Vocabulary by topic', '', 'Minimum in the brief: 25–40 lexical units and 8 exercises × 10 tasks (80) per topic.', '', '| Group | Topic | Kind | Words | Questions | Missing words (to 25) | Missing questions (to 80) |', '|---|---|---|---:|---:|---:|---:|');
  for (const g of index.vocabulary) for (const tp of g.topics) lines.push(`| ${g.title} | ${tp.title} | ${tp.kind} | ${tp.counts.words} | ${tp.counts.sourceItems} | ${Math.max(0, 25 - (tp.counts.words || 0))} | ${Math.max(0, 80 - tp.counts.sourceItems)} |`);
  lines.push('', '## Tests', '', '| Test | Questions |', '|---|---:|');
  for (const ts of index.tests) lines.push(`| ${ts.title} | ${ts.questionIds.length} |`);
  const errs = issues.filter((i) => i.level === 'error');
  const warns = issues.filter((i) => i.level === 'warning');
  lines.push('', '## Validation', '', `- Errors: **${errs.length}**`, `- Warnings: **${warns.length}**`);
  for (const w of warns.slice(0, 80)) lines.push(`  - ${w.id}: ${w.msg}`);
  void allQ;
  fs.writeFileSync(path.join(ROOT, 'CONTENT_REPORT.md'), lines.join('\n') + '\n');
}

main();
