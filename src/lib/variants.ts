import type { ExerciseType, Question } from '../types';
import { hashString } from './random';

export const TYPE_LABEL: Record<ExerciseType, string> = {
  multiple_choice: 'Multiple choice',
  click_option: 'Click the correct option',
  fill_gap: 'Fill in the gap',
  drag_drop: 'Drag and drop',
  sentence_builder: 'Sentence builder',
  find_mistake: 'Find the mistake',
  transformation: 'Sentence transformation',
  matching: 'Matching',
  sorting: 'Sorting',
  correct_incorrect: 'Correct or incorrect',
  multi_select: 'Choose all correct answers',
  interactive_text: 'Interactive text',
  dialogue: 'Dialogue completion',
  odd_one_out: 'Odd one out',
  meaning_difference: 'Meaning differences',
  error_paragraph: 'Error correction paragraph',
  context_detective: 'Context detective',
  flashcard: 'Flashcards',
};

export const INSTRUCTION: Partial<Record<ExerciseType, string>> = {
  multiple_choice: 'Choose the correct answer.',
  click_option: 'Click the correct option in the sentence.',
  fill_gap: 'Complete the sentence. Use the word in brackets in the correct form.',
  drag_drop: 'Drag the correct card into the gap (or tap a card, then tap the gap).',
  correct_incorrect: 'Is this sentence correct or incorrect?',
  find_mistake: 'Click the incorrect word or phrase, then correct it. If the sentence is correct, choose “No mistakes”.',
};

/** Split text into tokens; punctuation becomes separate tokens. */
export function tokenize(text: string): string[] {
  return text.match(/[A-Za-z0-9À-ÿ’'£$€%-]+(?:[’'][A-Za-z]+)?|[^\sA-Za-z0-9]/g) || [];
}

export function isWordToken(t: string): boolean {
  return /[A-Za-z0-9]/.test(t);
}

export function joinTokens(tokens: string[]): string {
  return tokens
    .join(' ')
    .replace(/\s+([,.!?;:)%])/g, '$1')
    .replace(/([(£$€])\s+/g, '$1')
    .replace(/\s+([’']s\b)/g, '$1');
}

function fullSentence(q: Question, fill: string): string {
  return q.question.replace(/_{3,}/, fill);
}

/** Choose deterministically whether a derived judgement item shows the correct form. */
function showsCorrect(q: Question): boolean {
  return hashString(q.sourceId + ':ci') % 4 === 0;
}

function pickDistractor(q: Question, salt: string): string {
  const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer;
  const wrong = (q.options || []).filter((o) => o !== correct && o !== '—');
  return wrong[hashString(q.sourceId + salt) % wrong.length];
}

/** Derive a question of another mechanic from a gap item. */
export function deriveVariant(q: Question, type: ExerciseType): Question {
  if (type === q.type) return q;
  const correct = Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer;
  const base: Question = { ...q, id: `${q.sourceId}~${type}`, type, instruction: INSTRUCTION[type] || q.instruction };
  if (q.type === 'find_mistake' && type === 'correct_incorrect') {
    return { ...base, options: ['Correct', 'Incorrect'], correctAnswer: q.errors?.length ? 'Incorrect' : 'Correct', tokens: undefined, errors: undefined };
  }
  if (q.type === 'context_detective' && type === 'click_option') {
    return base;
  }
  switch (type) {
    case 'click_option':
    case 'drag_drop':
      return base;
    case 'multiple_choice':
      return base;
    case 'fill_gap':
      return { ...base, options: undefined, instruction: q.base ? INSTRUCTION.fill_gap! : 'Complete the sentence with one suitable word or phrase.' };
    case 'correct_incorrect': {
      const good = showsCorrect(q);
      const shown = good ? correct : pickDistractor(q, 'ci');
      return {
        ...base,
        question: fullSentence(q, shown).replace(/\s*\([^)]*\)\s*$/, ''),
        options: ['Correct', 'Incorrect'],
        correctAnswer: good ? 'Correct' : 'Incorrect',
        acceptable: undefined,
        explanation: good ? q.explanation : `${q.explanation} Correct version: ${fullSentence(q, correct).replace(/\s*\([^)]*\)\s*$/, '')}`,
      };
    }
    case 'find_mistake': {
      const good = hashString(q.sourceId + ':fm') % 4 === 0;
      const shown = good ? correct : pickDistractor(q, 'fm');
      const clean = q.question.replace(/\s*\([^)]*\)\s*$/, '');
      const [before, after] = clean.split(/_{3,}/);
      const tokens = [...tokenize(before || ''), shown, ...tokenize(after || '')];
      const idx = tokenize(before || '').length;
      return {
        ...base,
        question: joinTokens(tokens),
        tokens,
        errors: good ? [] : [{ token: idx, corrections: [correct, ...(q.acceptable || [])] }],
        options: undefined,
        correctAnswer: good ? 'No mistakes' : correct,
      };
    }
    default:
      return base;
  }
}

export function canDerive(q: Question, type: ExerciseType): boolean {
  if (q.type === type) return true;
  if (!q.variants?.includes(type)) return false;
  if (type === 'fill_gap') return !!q.base || (q.options?.length ?? 0) > 0;
  return true;
}
