// Shared compiler: turns authoring DSL into Question objects.
import type { Category, ErrorSpot, Level, Question, TextGap, Word } from '../src/types';
import type { ItemBank } from '../content-src/dsl';
import { hashString } from '../src/lib/random';
import { tokenize, joinTokens } from '../src/lib/variants';

export interface Ctx {
  category: Category;
  topicId: string;
  topic: string;
  level: Level;
  why: string;
  examples: string[];
  discussion: string[];
  tags: string[];
}

const GAP_VARIANTS: Question['variants'] = ['multiple_choice', 'click_option', 'fill_gap', 'drag_drop', 'correct_incorrect', 'find_mistake'];

function splitMeta(raw: string): { body: string; expl?: string; hint?: string; diff: 1 | 2 | 3 } {
  let s = raw.trim();
  let diff: 1 | 2 | 3 = 2;
  if (s.startsWith('!')) {
    diff = 3;
    s = s.slice(1).trim();
  }
  let hint: string | undefined;
  const hi = s.indexOf(' ?? ');
  if (hi >= 0) {
    hint = s.slice(hi + 4).trim();
    s = s.slice(0, hi);
  }
  let expl: string | undefined;
  const ei = s.indexOf(' # ');
  if (ei >= 0) {
    expl = s.slice(ei + 3).trim();
    s = s.slice(0, ei);
  }
  return { body: s.trim(), expl, hint, diff };
}

function idFor(ctx: Ctx, kind: string, text: string): string {
  return `${ctx.topicId}_${kind}_${hashString(text).toString(36)}`;
}

function baseQ(ctx: Ctx, kind: string, raw: string, i: number, extra: Partial<Question>): Question {
  const id = idFor(ctx, kind, raw);
  return {
    id,
    sourceId: id,
    category: ctx.category,
    topic: ctx.topic,
    topicId: ctx.topicId,
    level: ctx.level,
    difficulty: 2,
    type: 'multiple_choice',
    instruction: 'Choose the correct answer.',
    question: '',
    correctAnswer: '',
    explanation: ctx.why,
    example: ctx.examples.length ? ctx.examples[i % ctx.examples.length] : undefined,
    discussion: ctx.discussion.length ? ctx.discussion[i % ctx.discussion.length] : undefined,
    tags: [...ctx.tags, kind],
    ...extra,
  };
}

const GAP_RE = /\{([^}]+)\}(?:\(([^)]+)\))?/;

export function parseGapItem(ctx: Ctx, raw: string, i: number, kind = 'g'): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  let context: string | undefined;
  let sentence = body;
  if (body.includes(' >> ')) {
    [context, sentence] = body.split(' >> ').map((x) => x.trim());
  }
  const m = sentence.match(GAP_RE);
  if (!m) throw new Error(`[${ctx.topicId}] gap item without {..}: ${raw}`);
  const parts = m[1].split('|').map((x) => x.trim());
  const accepted = parts[0].split('/').map((x) => x.trim());
  const correct = accepted[0];
  const distractors = parts.slice(1);
  const question = sentence.replace(GAP_RE, '___');
  const hasOptions = distractors.length > 0;
  const isCd = !!context;
  return baseQ(ctx, isCd ? 'cd' : kind, raw, i, {
    type: isCd ? 'context_detective' : hasOptions ? 'multiple_choice' : 'fill_gap',
    instruction: isCd ? 'Read the situation and choose the most natural option.' : hasOptions ? 'Choose the correct answer.' : 'Complete the sentence.',
    question,
    context,
    options: hasOptions ? [correct, ...distractors] : undefined,
    correctAnswer: correct,
    acceptable: accepted.slice(1).length ? accepted.slice(1) : undefined,
    base: m[2],
    explanation: expl || ctx.why,
    hint,
    difficulty: diff,
    variants: isCd ? ['click_option'] : hasOptions ? GAP_VARIANTS : ['fill_gap'],
  });
}

const ERR_RE = /\[([^\]>]+)>([^\]]+)\]/g;

/** Parse text with [wrong>right] markers into tokens + error spots. */
export function parseErrors(text: string): { tokens: string[]; errors: ErrorSpot[] } {
  const tokens: string[] = [];
  const errors: ErrorSpot[] = [];
  let last = 0;
  for (const m of text.matchAll(ERR_RE)) {
    tokens.push(...tokenize(text.slice(last, m.index)));
    errors.push({ token: tokens.length, corrections: m[2].split('/').map((x) => x.trim()) });
    tokens.push(m[1].trim());
    last = m.index! + m[0].length;
  }
  tokens.push(...tokenize(text.slice(last)));
  return { tokens, errors };
}

export function parseCorrectItem(ctx: Ctx, raw: string, i: number): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  const { tokens, errors } = parseErrors(body);
  const fixed = tokens.slice();
  for (const e of errors) fixed[e.token] = e.corrections[0];
  return baseQ(ctx, 'c', raw, i, {
    type: 'find_mistake',
    instruction: 'Click the incorrect word or phrase, then correct it. If the sentence is correct, choose “No mistakes”.',
    question: joinTokens(tokens),
    tokens,
    errors,
    correctAnswer: errors.length ? errors[0].corrections[0] : 'No mistakes',
    explanation: (expl || ctx.why) + (errors.length ? ` Correct version: ${joinTokens(fixed)}` : ''),
    hint,
    difficulty: diff,
    variants: ['correct_incorrect'],
  });
}

export function parseTransformation(ctx: Ctx, raw: string, i: number): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  const [original, keyword, frame, answers] = body.split(' | ').map((x) => x.trim());
  if (!answers || !frame.includes('___')) throw new Error(`[${ctx.topicId}] bad transformation: ${raw}`);
  const acc = answers.split('/').map((x) => x.trim());
  return baseQ(ctx, 't', raw, i, {
    type: 'transformation',
    instruction: `Complete the second sentence so that it means the same as the first. Use the word in capitals.`,
    question: frame,
    original,
    keyword,
    frame,
    correctAnswer: acc[0],
    acceptable: acc.slice(1),
    explanation: expl || ctx.why,
    hint,
    difficulty: diff,
  });
}

export function parseBuilder(ctx: Ctx, raw: string, i: number): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  const versions = body.split(' ~ ').map((x) => x.trim());
  const main = versions[0];
  const end = /[.?!]$/.test(main) ? main.slice(-1) : '';
  const words = (end ? main.slice(0, -1) : main).split(/\s+/);
  const keepCase = words[0] === 'I' || /^I'/.test(words[0]) || /[A-Z].*[A-Z]/.test(words[0]) || body.startsWith('^');
  const tokens = words.map((w, k) => (k === 0 && !keepCase ? w.charAt(0).toLowerCase() + w.slice(1) : w));
  return baseQ(ctx, 's', raw, i, {
    type: 'sentence_builder',
    instruction: 'Put the words in the correct order to make a sentence.',
    question: end,
    tokens,
    correctAnswer: main,
    acceptable: versions.slice(1),
    explanation: expl || ctx.why,
    hint,
    difficulty: diff,
  });
}

export function parseMultiSelect(ctx: Ctx, raw: string, i: number): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  const [q, ...opts] = body.split(' | ').map((x) => x.trim());
  const correct = opts.filter((o) => o.startsWith('+')).map((o) => o.slice(1));
  return baseQ(ctx, 'ms', raw, i, {
    type: 'multi_select',
    instruction: 'Choose ALL the correct answers.',
    question: q,
    options: opts.map((o) => o.replace(/^\+/, '')),
    correctAnswer: correct,
    explanation: expl || ctx.why,
    hint,
    difficulty: diff,
  });
}

export function parseOdd(ctx: Ctx, raw: string, i: number): Question {
  const { body, expl, hint, diff } = splitMeta(raw);
  const [q, ...opts] = body.split(' | ').map((x) => x.trim());
  const odd = opts.find((o) => o.startsWith('*'));
  if (!odd) throw new Error(`[${ctx.topicId}] odd one out without *: ${raw}`);
  return baseQ(ctx, 'oo', raw, i, {
    type: 'odd_one_out',
    instruction: 'Choose the odd one out.',
    question: q,
    options: opts.map((o) => o.replace(/^\*/, '')),
    correctAnswer: odd.slice(1),
    explanation: expl || ctx.why,
    hint,
    difficulty: diff,
  });
}

const TGAP_RE = /\{(=)?([^}]+?)(?:\(([^)]+)\))?\}/g;

export function parseTextGaps(text: string): { text: string; gaps: TextGap[] } {
  const gaps: TextGap[] = [];
  const out = text.replace(TGAP_RE, (_all, typed, inner: string, base?: string) => {
    if (typed) {
      gaps.push({ answers: inner.split('/').map((x) => x.trim()), base });
    } else {
      const parts = inner.split('|').map((x) => x.trim());
      const acc = parts[0].split('/').map((x) => x.trim());
      gaps.push({ answers: acc, options: [acc[0], ...parts.slice(1)], base });
    }
    return `{{${gaps.length - 1}}}`;
  });
  return { text: out, gaps };
}

export function compileBank(ctx: Ctx, bank: ItemBank): Question[] {
  const out: Question[] = [];
  bank.g?.forEach((r, i) => out.push(parseGapItem(ctx, r, i)));
  bank.cd?.forEach((r, i) => out.push(parseGapItem(ctx, r, i, 'cd')));
  bank.c?.forEach((r, i) => out.push(parseCorrectItem(ctx, r, i)));
  bank.t?.forEach((r, i) => out.push(parseTransformation(ctx, r, i)));
  bank.s?.forEach((r, i) => out.push(parseBuilder(ctx, r, i)));
  bank.ms?.forEach((r, i) => out.push(parseMultiSelect(ctx, r, i)));
  bank.oo?.forEach((r, i) => out.push(parseOdd(ctx, r, i)));
  bank.md?.forEach(([s1, s2, m1, m2, expl], i) =>
    out.push(
      baseQ(ctx, 'md', s1 + s2, i, {
        type: 'meaning_difference',
        instruction: 'Match each sentence to its meaning.',
        question: 'What is the difference in meaning?',
        pairs: [
          [s1, m1],
          [s2, m2],
        ],
        correctAnswer: [m1, m2],
        explanation: expl,
      }),
    ),
  );
  bank.mt?.forEach((m, i) =>
    out.push(
      baseQ(ctx, 'mt', m.title + JSON.stringify(m.pairs), i, {
        type: 'matching',
        instruction: m.title,
        question: m.title,
        pairs: m.pairs,
        correctAnswer: m.pairs.map((p) => p[1]),
        explanation: m.expl,
      }),
    ),
  );
  bank.so?.forEach((m, i) =>
    out.push(
      baseQ(ctx, 'so', m.title + JSON.stringify(m.groups), i, {
        type: 'sorting',
        instruction: m.title,
        question: m.title,
        groups: m.groups,
        correctAnswer: Object.keys(m.groups),
        explanation: m.expl,
      }),
    ),
  );
  bank.tx?.forEach((m, i) => {
    const { text, gaps } = parseTextGaps(m.text);
    out.push(
      baseQ(ctx, 'tx', m.text, i, {
        type: 'interactive_text',
        instruction: 'Read the text and complete the gaps.',
        title: m.title,
        question: m.title,
        text,
        gaps,
        correctAnswer: gaps.map((g) => g.answers[0]),
        explanation: m.expl,
        difficulty: 3,
      }),
    );
  });
  bank.dl?.forEach((m, i) => {
    const gaps: TextGap[] = [];
    const lines = m.lines.map((l) => {
      const idx = l.indexOf(':');
      const speaker = l.slice(0, idx).trim();
      const parsed = parseTextGaps(l.slice(idx + 1).trim());
      const shifted = parsed.text.replace(/\{\{(\d+)\}\}/g, (_x, n) => `{{${Number(n) + gaps.length}}}`);
      gaps.push(...parsed.gaps);
      return { speaker, text: shifted };
    });
    out.push(
      baseQ(ctx, 'dl', m.lines.join('\n'), i, {
        type: 'dialogue',
        instruction: 'Complete the dialogue with the most natural options.',
        title: m.title,
        question: m.title,
        lines,
        gaps,
        correctAnswer: gaps.map((g) => g.answers[0]),
        explanation: m.expl,
      }),
    );
  });
  bank.ep?.forEach((m, i) => {
    const { tokens, errors } = parseErrors(m.text);
    out.push(
      baseQ(ctx, 'ep', m.text, i, {
        type: 'error_paragraph',
        instruction: `This text contains ${errors.length} mistakes. Click each incorrect word and correct it.`,
        title: m.title,
        question: m.title,
        tokens,
        errors,
        correctAnswer: errors.map((e) => e.corrections[0]),
        explanation: m.expl,
        difficulty: 3,
      }),
    );
  });
  return out;
}

// ---------------- vocabulary ----------------

export function parseWord(line: string, topicId: string): Word {
  const f = line.split('|').map((x) => x.trim());
  if (f.length < 12) throw new Error(`[${topicId}] word line has ${f.length} fields: ${line}`);
  const [word, pos, level, ipa, def, ru, ex1, ex2, coll, syn, ant, form, mistake] = f;
  const list = (s: string) => (s ? s.split(';').map((x) => x.trim()).filter(Boolean) : []);
  return {
    id: `${topicId}__${word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    word,
    pos,
    level: level as Level,
    ipa,
    def,
    ru,
    examples: [ex1, ex2].filter(Boolean),
    collocations: list(coll),
    synonyms: list(syn),
    antonyms: list(ant),
    formality: form === 'f' ? 'formal' : form === 'i' ? 'informal' : 'neutral',
    mistake: mistake || undefined,
    topicId,
  };
}
