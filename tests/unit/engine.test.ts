import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { matchesAny, expandContractions, basicNormalize } from '../../src/lib/normalize';
import { grade, isAnswered } from '../../src/lib/grade';
import { deriveVariant, canDerive } from '../../src/lib/variants';
import { review, status, emptySrs } from '../../src/lib/srs';
import { importText, parseCSV, CSV_TEMPLATE } from '../../src/lib/importers';
import type { ContentIndex, Question, TopicChunk } from '../../src/types';

const GEN = path.resolve(__dirname, '../../src/content/generated');
const index: ContentIndex = JSON.parse(fs.readFileSync(path.join(GEN, 'index.json'), 'utf8'));
const chunks: TopicChunk[] = fs.readdirSync(path.join(GEN, 'topics')).map((f) => JSON.parse(fs.readFileSync(path.join(GEN, 'topics', f), 'utf8')));
const all: Question[] = chunks.flatMap((c) => c.questions);

describe('answer normalisation', () => {
  it('ignores case, spaces and typographic apostrophes', () => {
    expect(matchesAny('  HAVE   Lived ', ['have lived'])).toBe(true);
    expect(matchesAny('I’ve lived', ["I've lived"])).toBe(true);
  });
  it('accepts contractions in both directions', () => {
    expect(matchesAny("haven't seen", ['have not seen'])).toBe(true);
    expect(matchesAny('will not', ["won't"])).toBe(true);
    expect(matchesAny('cannot', ["can't"])).toBe(true);
    expect(expandContractions("she's")).toContain('she has');
    expect(expandContractions("she's")).toContain('she is');
  });
  it('accepts British and American spelling', () => {
    expect(matchesAny('realize', ['realise'])).toBe(true);
    expect(matchesAny('traveled', ['travelled'])).toBe(true);
    expect(matchesAny('color', ['colour'])).toBe(true);
  });
  it('tolerates final punctuation', () => {
    expect(matchesAny('I have never seen such a place.', ['I have never seen such a place'])).toBe(true);
    expect(basicNormalize('Hello, world!')).toBe('hello world');
  });
  it('rejects wrong answers and empty input', () => {
    expect(matchesAny('lived', ['have lived'])).toBe(false);
    expect(matchesAny('', ['x'])).toBe(false);
  });
});

describe('content database', () => {
  it('has the expected structure', () => {
    expect(index.grammar.length).toBe(15);
    expect(index.totals.grammarSubtopics).toBeGreaterThanOrEqual(150);
    expect(index.tests.length).toBeGreaterThanOrEqual(50);
  });
  it('has unique ids', () => {
    const ids = new Set<string>();
    for (const q of all) {
      expect(ids.has(q.id), q.id).toBe(false);
      ids.add(q.id);
    }
  });
  it('every authored question is answerable by its own correct answer', () => {
    let checked = 0;
    for (const q of all) {
      const ans = correctResponse(q);
      if (ans === undefined) continue;
      expect(grade(q, ans).correct, `${q.id} (${q.type})`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(5000);
  });
  it('every derived variant is answerable and its distractors are graded wrong', () => {
    let n = 0;
    for (const q of all) {
      for (const t of q.variants || []) {
        if (!canDerive(q, t)) continue;
        const v = deriveVariant(q, t);
        const ans = correctResponse(v);
        expect(ans, v.id).not.toBeUndefined();
        expect(grade(v, ans).correct, v.id).toBe(true);
        if (v.options && ['multiple_choice', 'click_option', 'drag_drop'].includes(v.type)) {
          for (const o of v.options.filter((o) => o !== v.correctAnswer)) expect(grade(v, o).correct, `${v.id} distractor ${o}`).toBe(false);
        }
        n++;
      }
    }
    expect(n).toBeGreaterThan(5000);
  });
});

/** Build the correct response for any mechanic. */
function correctResponse(q: Question): unknown {
  switch (q.type) {
    case 'multiple_choice':
    case 'click_option':
    case 'drag_drop':
    case 'odd_one_out':
    case 'context_detective':
    case 'correct_incorrect':
    case 'fill_gap':
    case 'transformation':
      return Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer;
    case 'sentence_builder': {
      // tokens are stored in the correct order
      return (q.tokens || []).map((_, i) => i);
    }
    case 'multi_select':
      return q.correctAnswer;
    case 'find_mistake':
      return q.errors?.length ? { token: q.errors[0].token, correction: q.errors[0].corrections[0] } : { token: -1, correction: '' };
    case 'error_paragraph':
      return Object.fromEntries((q.errors || []).map((e) => [e.token, e.corrections[0]]));
    case 'matching':
    case 'meaning_difference':
      return Object.fromEntries((q.pairs || []).map((_, i) => [i, i]));
    case 'sorting':
      return Object.fromEntries(Object.entries(q.groups || {}).flatMap(([g, items]) => items.map((it) => [it, g])));
    case 'interactive_text':
    case 'dialogue':
      return (q.gaps || []).map((g) => g.answers[0]);
    case 'flashcard':
      return 'know';
  }
  return undefined;
}

describe('grading of each mechanic', () => {
  const base = { id: 'x', sourceId: 'x', category: 'grammar' as const, topic: 't', topicId: 't', level: 'B1' as const, difficulty: 2 as const, instruction: 'i', explanation: 'e', tags: [] };
  it('find the mistake: needs the right token and correction', () => {
    const q: Question = { ...base, type: 'find_mistake', question: 'She suggested to go', tokens: ['She', 'suggested', 'to go'], errors: [{ token: 2, corrections: ['going'] }], correctAnswer: 'going' };
    expect(grade(q, { token: 2, correction: 'going' }).correct).toBe(true);
    expect(grade(q, { token: 2, correction: 'go' }).correct).toBe(false);
    expect(grade(q, { token: 1, correction: 'going' }).correct).toBe(false);
    expect(grade(q, { token: -1, correction: '' }).correct).toBe(false);
  });
  it('no-mistake sentences', () => {
    const q: Question = { ...base, type: 'find_mistake', question: 'OK', tokens: ['OK'], errors: [], correctAnswer: 'No mistakes' };
    expect(grade(q, { token: -1, correction: '' }).correct).toBe(true);
    expect(grade(q, { token: 0, correction: 'x' }).correct).toBe(false);
  });
  it('matching gives partial credit', () => {
    const q: Question = { ...base, type: 'matching', question: '', pairs: [['a', '1'], ['b', '2'], ['c', '3']], correctAnswer: [] };
    const r = grade(q, { 0: 0, 1: 2, 2: 1 });
    expect(r.correct).toBe(false);
    expect(r.score).toBeCloseTo(1 / 3);
    expect(isAnswered(q, { 0: 0 })).toBe(false);
  });
  it('multi-select requires the exact set', () => {
    const q: Question = { ...base, type: 'multi_select', question: '', options: ['a', 'b', 'c'], correctAnswer: ['a', 'c'] };
    expect(grade(q, ['c', 'a']).correct).toBe(true);
    expect(grade(q, ['a']).correct).toBe(false);
    expect(grade(q, ['a', 'b', 'c']).correct).toBe(false);
  });
  it('sentence builder accepts alternatives', () => {
    const q: Question = { ...base, type: 'sentence_builder', question: '.', tokens: ['I', 'normally', 'drive'], correctAnswer: 'I normally drive', acceptable: ['Normally I drive'] };
    expect(grade(q, [0, 1, 2]).correct).toBe(true);
    expect(grade(q, ['Normally', 'I', 'drive']).correct).toBe(true);
    expect(grade(q, [2, 1, 0]).correct).toBe(false);
  });
});

describe('spaced repetition', () => {
  it('promotes on success and resets on repeated mistakes', () => {
    let r = review(emptySrs(), true, 0);
    expect(r.box).toBe(1);
    expect(status(r, 0)).toBe('Learning');
    r = review({ ...r, due: 0 }, true, 1);
    r = review({ ...r, due: 0 }, true, 2);
    expect(r.box).toBe(3);
    r = review(r, false, 3);
    r = review(r, false, 4);
    expect(r.box).toBe(0);
    expect(status(r, 5)).toBe('Needs Review');
  });
  it('uses 1/3/7/14/30 day intervals', () => {
    const DAY = 86_400_000;
    let r = emptySrs();
    const gaps: number[] = [];
    let now = 0;
    for (let i = 0; i < 5; i++) {
      r = review(r, true, now);
      gaps.push((r.due - now) / DAY);
      now = r.due;
    }
    expect(gaps).toEqual([1, 3, 7, 14, 30]);
  });
});

describe('import', () => {
  it('parses the CSV template', () => {
    const rows = parseCSV(CSV_TEMPLATE);
    expect(rows.length).toBe(3);
    const r = importText(CSV_TEMPLATE, 'csv');
    expect(r.errors).toEqual([]);
    expect(r.questions.length).toBe(3);
  });
  it('rejects broken questions', () => {
    const r = importText(JSON.stringify([{ type: 'multiple_choice', question: 'A ___ B', options: ['x', 'x'], correctAnswer: 'y' }]), 'json');
    expect(r.questions.length).toBe(0);
    expect(r.errors.length).toBeGreaterThan(0);
  });
  it('parses find-the-mistake markers', () => {
    const r = importText(JSON.stringify([{ type: 'find_mistake', question: 'She suggested [to go>going] out.' }]), 'json');
    expect(r.questions[0].errors?.[0].corrections).toEqual(['going']);
  });
});
