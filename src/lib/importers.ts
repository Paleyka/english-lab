// Import / build custom exercises (teacher-made, AI-generated, JSON or CSV).
import type { ExerciseType, Level, Question } from '../types';
import { uid } from './random';
import { parseErrors } from '../../scripts/compile';
import { validateQuestions } from '../../scripts/validate';
import { joinTokens } from './variants';

const TYPES: ExerciseType[] = ['multiple_choice', 'click_option', 'fill_gap', 'drag_drop', 'sentence_builder', 'find_mistake', 'transformation', 'matching', 'sorting', 'correct_incorrect', 'multi_select', 'odd_one_out', 'context_detective', 'meaning_difference', 'interactive_text', 'dialogue', 'error_paragraph'];

type Raw = Record<string, unknown>;

/** Normalise a loosely-shaped object (from JSON, CSV or an AI model) into a Question. */
export function normaliseQuestion(r: Raw, defaults: { topic?: string; level?: Level } = {}): Question {
  const type = (TYPES.includes(r.type as ExerciseType) ? r.type : r.options ? 'multiple_choice' : 'fill_gap') as ExerciseType;
  const id = String(r.id || uid('custom'));
  const topic = String(r.topic || defaults.topic || 'Custom exercises');
  let question = String(r.question ?? '').replace(/_{2,}/g, '___');
  const options = Array.isArray(r.options) ? (r.options as unknown[]).map(String) : typeof r.options === 'string' && r.options ? String(r.options).split('|').map((s) => s.trim()) : undefined;
  let correct: string | string[] = Array.isArray(r.correctAnswer) ? (r.correctAnswer as unknown[]).map(String) : String(r.correctAnswer ?? '');
  const acceptable = Array.isArray(r.acceptable) ? (r.acceptable as unknown[]).map(String) : typeof r.acceptable === 'string' && r.acceptable ? String(r.acceptable).split('|') : undefined;
  const q: Question = {
    id,
    sourceId: id,
    category: r.category === 'vocabulary' ? 'vocabulary' : 'grammar',
    topic,
    topicId: 'custom',
    level: (['B1', 'B1+', 'B2', 'B2+'].includes(String(r.level)) ? r.level : defaults.level || 'B1') as Level,
    difficulty: ([1, 2, 3].includes(Number(r.difficulty)) ? Number(r.difficulty) : 2) as 1 | 2 | 3,
    type,
    instruction: String(r.instruction || 'Choose the correct answer.'),
    question,
    options,
    correctAnswer: correct,
    acceptable,
    explanation: String(r.explanation || 'Teacher-made exercise.'),
    hint: r.hint ? String(r.hint) : undefined,
    example: r.example ? String(r.example) : undefined,
    discussion: r.discussion ? String(r.discussion) : undefined,
    tags: Array.isArray(r.tags) ? (r.tags as unknown[]).map(String) : ['custom'],
    custom: true,
  };
  if (type === 'find_mistake' || type === 'error_paragraph') {
    const src = String(r.text || r.question || '');
    if (src.includes('[')) {
      const { tokens, errors } = parseErrors(src);
      q.tokens = tokens;
      q.errors = errors;
      q.question = joinTokens(tokens);
      q.correctAnswer = errors.length ? errors[0].corrections[0] : 'No mistakes';
    } else {
      q.tokens = (r.tokens as string[]) || [];
      q.errors = (r.errors as Question['errors']) || [];
    }
  }
  if (type === 'transformation') {
    q.original = String(r.original || '');
    q.keyword = String(r.keyword || '').toUpperCase();
    q.frame = String(r.frame || question);
    q.question = q.frame;
  }
  if (type === 'sentence_builder') {
    const s = String(Array.isArray(correct) ? correct[0] : correct);
    const end = /[.?!]$/.test(s) ? s.slice(-1) : '';
    q.tokens = (end ? s.slice(0, -1) : s).split(/\s+/);
    q.question = end;
  }
  if (type === 'correct_incorrect' && !options) q.options = ['Correct', 'Incorrect'];
  if (type === 'matching' || type === 'meaning_difference') q.pairs = (r.pairs as [string, string][]) || [];
  if (type === 'sorting') q.groups = (r.groups as Record<string, string[]>) || {};
  if (type === 'multi_select' && !Array.isArray(correct)) q.correctAnswer = String(correct).split('|');
  if (['multiple_choice', 'click_option', 'drag_drop'].includes(type) && options && !question.includes('___')) {
    // allow "{answer}" style or plain questions
    question = question || '___';
    q.question = question;
  }
  if (['multiple_choice'].includes(type) && options && question.includes('___')) q.variants = ['click_option', 'drag_drop', 'correct_incorrect', 'fill_gap'];
  return q;
}

export function parseCSV(text: string): Raw[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === ';' || c === '\t') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

export interface ImportResult {
  questions: Question[];
  errors: string[];
}

export function importText(text: string, kind: 'json' | 'csv', defaults: { topic?: string; level?: Level } = {}): ImportResult {
  let raws: Raw[] = [];
  const errors: string[] = [];
  try {
    if (kind === 'json') {
      const data = JSON.parse(text);
      raws = Array.isArray(data) ? data : Array.isArray(data?.questions) ? data.questions : [data];
    } else raws = parseCSV(text);
  } catch (e) {
    return { questions: [], errors: [`Could not parse ${kind.toUpperCase()}: ${(e as Error).message}`] };
  }
  const questions = raws.map((r) => normaliseQuestion(r, defaults));
  const issues = validateQuestions(questions).filter((i) => i.level === 'error' && !i.msg.startsWith('gap question'));
  const bad = new Set(issues.map((i) => i.id));
  for (const i of issues) errors.push(`${i.id}: ${i.msg}`);
  return { questions: questions.filter((q) => !bad.has(q.id)), errors };
}

export const CSV_TEMPLATE = `type,question,options,correctAnswer,acceptable,explanation,hint,level,topic
multiple_choice,I ___ here since 2020.,live|lived|have lived|am living,have lived,,Present Perfect for situations continuing up to now.,Look at "since".,B1,Present Perfect
fill_gap,She ___ (work) here for five years before she moved abroad.,,had worked,had been working,Past Perfect for an earlier past action.,,B1+,Past Perfect
correct_incorrect,I am looking forward to meet you.,,Incorrect,,"look forward to + -ing: meeting",,B1,Gerunds
`;
