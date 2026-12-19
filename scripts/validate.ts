import type { Question, Word } from '../src/types';
import { basicNormalize } from '../src/lib/normalize';

export interface Issue {
  level: 'error' | 'warning';
  id: string;
  msg: string;
}

export function validateQuestions(qs: Question[]): Issue[] {
  const issues: Issue[] = [];
  const err = (id: string, msg: string) => issues.push({ level: 'error', id, msg });
  const warn = (id: string, msg: string) => issues.push({ level: 'warning', id, msg });
  const ids = new Set<string>();
  const texts = new Map<string, string>();

  for (const q of qs) {
    if (ids.has(q.id)) err(q.id, 'duplicate id');
    ids.add(q.id);
    for (const f of ['id', 'category', 'topic', 'topicId', 'level', 'type', 'instruction', 'explanation'] as const) {
      if (!q[f]) err(q.id, `missing field ${f}`);
    }
    if (q.correctAnswer === '' || (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0)) err(q.id, 'missing correct answer');

    if (/[{}]/.test(q.question || '')) err(q.id, `stray braces in question (only one gap allowed per item): ${(q.question || '').slice(0, 70)}`);
    // duplicate content (same mechanic, same text) inside a topic
    if (q.type !== 'flashcard') {
      const key = `${q.topicId}|${q.type}|${basicNormalize((q.context || '') + q.question + (q.original || '') + (q.text || '') + JSON.stringify(q.pairs || q.groups || q.tokens || ''))}|${JSON.stringify(q.correctAnswer)}`;
      if (texts.has(key)) err(q.id, `duplicate of ${texts.get(key)}: "${(q.question || q.original || q.text || "").slice(0, 70)}"`);
      texts.set(key, q.id);
    }

    if (q.options) {
      const norm = q.options.map(basicNormalize);
      if (new Set(norm).size !== norm.length) err(q.id, `duplicate options: ${q.options.join(' | ')}`);
      if (q.options.length < 2) err(q.id, 'fewer than 2 options');
      const corr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
      for (const c of corr) if (!q.options.includes(c)) err(q.id, `correct answer "${c}" not among options`);
      if (q.acceptable) {
        for (const a of q.acceptable) {
          if (q.options.slice(1).map(basicNormalize).includes(basicNormalize(a)) && !corr.includes(a)) err(q.id, `acceptable answer "${a}" is also a distractor`);
        }
      }
    }
    if (['multiple_choice', 'fill_gap', 'context_detective'].includes(q.type) && q.question && !q.question.includes('___') && q.category === 'grammar') {
      err(q.id, 'gap question without ___');
    }
    if ((q.question.match(/_{3,}/g) || []).length > 1) err(q.id, 'more than one gap');
    if (q.type === 'transformation') {
      if (!q.frame?.includes('___')) err(q.id, 'transformation frame lacks ___');
      if (!q.keyword) err(q.id, 'transformation without keyword');
      const kw = q.keyword?.toLowerCase();
      const answers = [q.correctAnswer as string, ...(q.acceptable || [])];
      if (kw && !answers.some((a) => a.toLowerCase().split(/[\s']+/).some((w) => w.startsWith(kw.slice(0, Math.max(3, kw.length - 2)))))) warn(q.id, `keyword ${q.keyword} not visible in answers`);
    }
    if (q.type === 'find_mistake' || q.type === 'error_paragraph') {
      if (!q.tokens?.length) err(q.id, 'no tokens');
      for (const e of q.errors || []) {
        if (e.token < 0 || e.token >= (q.tokens?.length || 0)) err(q.id, 'error token out of range');
        if (e.corrections.some((c) => basicNormalize(c) === basicNormalize(q.tokens![e.token]))) err(q.id, 'correction equals the wrong token');
      }
      if (q.type === 'error_paragraph' && (q.errors?.length || 0) < 2) warn(q.id, 'error paragraph has fewer than 2 errors');
    }
    if (q.type === 'matching' || q.type === 'meaning_difference') {
      const rights = (q.pairs || []).map((p) => basicNormalize(p[1]));
      if (new Set(rights).size !== rights.length) err(q.id, 'matching has duplicate right side');
      if ((q.pairs || []).length < 2) err(q.id, 'matching needs 2+ pairs');
    }
    if (q.type === 'sorting') {
      const all = Object.values(q.groups || {}).flat();
      if (new Set(all).size !== all.length) err(q.id, 'sorting item appears twice');
      if (Object.keys(q.groups || {}).length < 2) err(q.id, 'sorting needs 2+ groups');
    }
    if (q.type === 'interactive_text' || q.type === 'dialogue') {
      const src = q.text || (q.lines || []).map((l) => l.text).join(' ');
      const n = (src.match(/\{\{\d+\}\}/g) || []).length;
      if (n !== (q.gaps || []).length) err(q.id, 'gap placeholders do not match gaps');
      for (const g of q.gaps || []) {
        if (g.options && new Set(g.options.map(basicNormalize)).size !== g.options.length) err(q.id, `text gap with duplicate options: ${g.options.join('|')}`);
      }
      if (q.type === 'interactive_text') {
        const words = src.replace(/\{\{\d+\}\}/g, 'x').split(/\s+/).length;
        if (words < 100) warn(q.id, `interactive text has only ${words} words`);
      }
    }
    if (q.type === 'multi_select') {
      const c = q.correctAnswer as string[];
      if (!c.length) err(q.id, 'multi-select without correct answers');
    }
    if (q.type === 'sentence_builder' && (q.tokens?.length || 0) < 3) err(q.id, 'sentence builder too short');
  }
  return issues;
}

export function validateWords(words: Word[]): Issue[] {
  const issues: Issue[] = [];
  const seen = new Map<string, string>();
  for (const w of words) {
    if (seen.has(w.id)) issues.push({ level: 'error', id: w.id, msg: 'duplicate word id' });
    seen.set(w.id, w.topicId);
    if (!w.def) issues.push({ level: 'error', id: w.id, msg: 'missing definition' });
    if (!w.pos) issues.push({ level: 'error', id: w.id, msg: 'missing part of speech' });
    if (w.examples.length < 2) issues.push({ level: 'error', id: w.id, msg: 'needs two examples' });
    for (const ex of w.examples) if (!/\*[^*]+\*/.test(ex)) issues.push({ level: 'error', id: w.id, msg: `example without *target*: ${ex}` });
    if (!['B1', 'B1+', 'B2', 'B2+'].includes(w.level)) issues.push({ level: 'error', id: w.id, msg: `bad level ${w.level}` });
    if (!w.ru) issues.push({ level: 'warning', id: w.id, msg: 'missing translation' });
    if (!w.ipa && !w.word.includes(' ')) issues.push({ level: 'warning', id: w.id, msg: 'missing IPA' });
  }
  return issues;
}
