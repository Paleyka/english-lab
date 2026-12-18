import type { GradeResult, Question } from '../types';
import { matchesAny, basicNormalize } from './normalize';

export type FindMistakeResponse = { token: number | null; correction: string };

function arr(v: string | string[]): string[] {
  return Array.isArray(v) ? v : [v];
}

export function expectedText(q: Question): string {
  switch (q.type) {
    case 'find_mistake': {
      if (!q.errors || q.errors.length === 0) return 'No mistakes';
      const e = q.errors[0];
      return `${q.tokens![e.token]} → ${e.corrections[0]}`;
    }
    case 'error_paragraph':
      return (q.errors || []).map((e) => `${q.tokens![e.token]} → ${e.corrections[0]}`).join('; ');
    case 'matching':
    case 'meaning_difference':
      return (q.pairs || []).map(([a, b]) => `${a} → ${b}`).join('; ');
    case 'sorting':
      return Object.entries(q.groups || {})
        .map(([g, items]) => `${g}: ${items.join(', ')}`)
        .join(' | ');
    case 'interactive_text':
    case 'dialogue':
      return (q.gaps || []).map((g, i) => `${i + 1}) ${g.answers[0]}`).join('  ');
    case 'multi_select':
      return arr(q.correctAnswer).join(', ');
    default:
      return arr(q.correctAnswer)[0];
  }
}

/** The complete correct sentence, when meaningful. */
export function correctSentence(q: Question): string | undefined {
  const ans = arr(q.correctAnswer)[0];
  if (q.question && q.question.includes('___') && typeof ans === 'string') {
    return q.question.replace(/_{3,}/, ans).replace(/\s*\([^)]*\)\s*$/, '');
  }
  if (q.type === 'transformation' && q.frame) return q.frame.replace(/_{3,}/, ans);
  if (q.type === 'sentence_builder') return ans;
  if (q.type === 'find_mistake' && q.tokens) {
    const t = q.tokens.slice();
    for (const e of q.errors || []) t[e.token] = e.corrections[0];
    return t.join(' ').replace(/\s+([,.!?;:])/g, '$1');
  }
  return undefined;
}

export function grade(q: Question, response: unknown): GradeResult {
  const expected = expectedText(q);
  const fail = (given?: string, parts?: boolean[], score = 0): GradeResult => ({
    correct: false,
    score,
    given,
    expected,
    parts,
  });
  const ok = (given?: string, parts?: boolean[]): GradeResult => ({ correct: true, score: 1, given, expected, parts });

  switch (q.type) {
    case 'multiple_choice':
    case 'click_option':
    case 'odd_one_out':
    case 'context_detective':
    case 'drag_drop':
    case 'correct_incorrect': {
      const r = typeof response === 'string' ? response : '';
      const accepted = [...arr(q.correctAnswer), ...(q.acceptable || [])];
      const correct = accepted.some((a) => basicNormalize(a) === basicNormalize(r));
      return correct ? ok(r) : fail(r);
    }
    case 'fill_gap':
    case 'transformation': {
      const r = typeof response === 'string' ? response : '';
      const accepted = [...arr(q.correctAnswer), ...(q.acceptable || [])];
      return matchesAny(r, accepted) ? ok(r) : fail(r);
    }
    case 'sentence_builder': {
      const r = Array.isArray(response) ? (response as (string | number)[]).map((x) => (typeof x === 'number' ? q.tokens![x] : x)).join(' ') : String(response ?? '');
      const accepted = [...arr(q.correctAnswer), ...(q.acceptable || [])];
      return matchesAny(r, accepted) ? ok(r) : fail(r);
    }
    case 'multi_select': {
      const r = Array.isArray(response) ? (response as string[]) : [];
      const want = new Set(arr(q.correctAnswer));
      const correct = r.length === want.size && r.every((x) => want.has(x));
      const hits = r.filter((x) => want.has(x)).length;
      const wrongs = r.length - hits;
      const score = Math.max(0, (hits - wrongs) / want.size);
      return correct ? ok(r.join(', ')) : fail(r.join(', '), undefined, score);
    }
    case 'find_mistake': {
      const r = (response || {}) as FindMistakeResponse;
      const errors = q.errors || [];
      if (errors.length === 0) return r.token === -1 ? ok('No mistakes') : fail(r.token != null && r.token >= 0 ? q.tokens![r.token] : '');
      const err = errors.find((e) => e.token === r.token);
      if (!err) return fail(r.token === -1 ? 'No mistakes' : r.token != null ? q.tokens![r.token] : '');
      const given = `${q.tokens![err.token]} → ${r.correction || '?'}`;
      return matchesAny(r.correction || '', err.corrections) ? ok(given) : fail(given, undefined, 0.5);
    }
    case 'error_paragraph': {
      const r = (response || {}) as Record<number, string>;
      const errors = q.errors || [];
      const flagged = Object.keys(r).map(Number);
      const parts = errors.map((e) => r[e.token] !== undefined && matchesAny(r[e.token], e.corrections));
      const falsePos = flagged.filter((t) => !errors.some((e) => e.token === t)).length;
      const hits = parts.filter(Boolean).length;
      const score = Math.max(0, (hits - falsePos) / Math.max(1, errors.length));
      const correct = hits === errors.length && falsePos === 0;
      const given = flagged.map((t) => `${q.tokens![t]} → ${r[t] || '?'}`).join('; ');
      return correct ? ok(given, parts) : fail(given, parts, score);
    }
    case 'matching':
    case 'meaning_difference': {
      const r = (response || {}) as Record<number, number>;
      const pairs = q.pairs || [];
      // response maps left index -> right index (into the original pairs order)
      const parts = pairs.map((_, i) => r[i] === i);
      const hits = parts.filter(Boolean).length;
      return hits === pairs.length ? ok(undefined, parts) : fail(undefined, parts, hits / pairs.length);
    }
    case 'sorting': {
      const r = (response || {}) as Record<string, string>;
      const items: [string, string][] = [];
      for (const [g, list] of Object.entries(q.groups || {})) for (const it of list) items.push([it, g]);
      const parts = items.map(([it, g]) => r[it] === g);
      const hits = parts.filter(Boolean).length;
      return hits === items.length ? ok(undefined, parts) : fail(undefined, parts, hits / items.length);
    }
    case 'interactive_text':
    case 'dialogue': {
      const r = (Array.isArray(response) ? response : []) as string[];
      const gaps = q.gaps || [];
      const parts = gaps.map((g, i) => (g.options ? g.answers.some((a) => basicNormalize(a) === basicNormalize(r[i] || '')) : matchesAny(r[i] || '', g.answers)));
      const hits = parts.filter(Boolean).length;
      return hits === gaps.length ? ok(r.join(' / '), parts) : fail(r.join(' / '), parts, hits / gaps.length);
    }
    case 'flashcard':
      return response === 'know' ? ok('I knew it') : fail('Not yet');
    default:
      return fail();
  }
}

/** Whether a response is complete enough to be checked. */
export function isAnswered(q: Question, response: unknown): boolean {
  if (response === undefined || response === null) return false;
  switch (q.type) {
    case 'fill_gap':
    case 'transformation':
      return typeof response === 'string' && response.trim().length > 0;
    case 'sentence_builder':
      return Array.isArray(response) && response.length === (q.tokens || []).length;
    case 'multi_select':
      return Array.isArray(response) && response.length > 0;
    case 'find_mistake': {
      const r = response as FindMistakeResponse;
      return r.token === -1 || (r.token != null && r.token >= 0 && !!r.correction?.trim());
    }
    case 'error_paragraph':
      return Object.keys(response as object).length > 0;
    case 'matching':
    case 'meaning_difference':
      return Object.keys(response as object).length === (q.pairs || []).length;
    case 'sorting': {
      const total = Object.values(q.groups || {}).reduce((n, l) => n + l.length, 0);
      return Object.keys(response as object).length === total;
    }
    case 'interactive_text':
    case 'dialogue':
      return Array.isArray(response) && (q.gaps || []).every((_, i) => !!(response as string[])[i]?.trim());
    default:
      return typeof response === 'string' && response.length > 0;
  }
}

/** Is this a free-text mechanic where self-assessment should be offered? */
export function allowsSelfAssessment(q: Question): boolean {
  return q.type === 'transformation' || q.type === 'fill_gap' || q.type === 'sentence_builder';
}
