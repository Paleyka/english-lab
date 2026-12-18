// Core data model for English Lab. Content JSON files follow these shapes.

export type Level = 'B1' | 'B1+' | 'B2' | 'B2+';
export type Category = 'grammar' | 'vocabulary';

export type ExerciseType =
  | 'multiple_choice'
  | 'click_option'
  | 'fill_gap'
  | 'drag_drop'
  | 'sentence_builder'
  | 'find_mistake'
  | 'transformation'
  | 'matching'
  | 'sorting'
  | 'correct_incorrect'
  | 'multi_select'
  | 'interactive_text'
  | 'dialogue'
  | 'odd_one_out'
  | 'meaning_difference'
  | 'error_paragraph'
  | 'context_detective'
  | 'flashcard';

/** A gap inside a text: either options (dropdown / chips) or free typing. */
export interface TextGap {
  answers: string[]; // first = canonical
  options?: string[]; // if present -> choose
  base?: string; // e.g. "(work)"
}

/** One error inside an error paragraph / find-the-mistake sentence. */
export interface ErrorSpot {
  token: number; // index in tokens
  corrections: string[];
}

export interface Question {
  id: string;
  /** id of the authored source item; variants of the same item share it */
  sourceId: string;
  category: Category;
  topic: string;
  topicId: string;
  level: Level;
  difficulty: 1 | 2 | 3;
  type: ExerciseType;
  instruction: string;
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  /** additional accepted answers for typed responses */
  acceptable?: string[];
  explanation: string;
  hint?: string;
  example?: string;
  discussion?: string;
  tags: string[];
  /** render variants the runtime may derive from this item */
  variants?: ExerciseType[];

  // ---- type specific payloads ----
  base?: string; // verb in brackets for fill_gap
  context?: string; // context detective situation
  tokens?: string[]; // find_mistake / error_paragraph / sentence_builder
  errors?: ErrorSpot[]; // find_mistake / error_paragraph (empty = no mistakes)
  keyword?: string; // transformation
  original?: string; // transformation source sentence
  frame?: string; // transformation frame with ___
  pairs?: [string, string][]; // matching / meaning_difference
  groups?: Record<string, string[]>; // sorting
  gaps?: TextGap[]; // interactive_text / dialogue
  text?: string; // interactive_text / dialogue / error_paragraph with {{n}} placeholders
  lines?: { speaker: string; text: string }[]; // dialogue
  title?: string;
  /** vocab: word id this question trains */
  wordId?: string;
  /** flashcard / spelling: audio text */
  audio?: string;
  custom?: boolean;
}

export interface LearnBlock {
  summary: string;
  forms?: [string, string][]; // label, formula
  table?: { head: string[]; rows: string[][] };
  use?: string[];
  examples?: string[];
  mistakes?: [string, string][]; // wrong, right
  compare?: string;
  timeline?: string; // timeline preset key
  teacher?: string; // extended explanation for teachers
  signal?: string[]; // signal words
}

export interface GrammarSubtopic {
  id: string;
  title: string;
  level: Level;
  categoryId: string;
  learn: LearnBlock;
  discussion: string[];
  counts: TopicCounts;
}

export interface GrammarCategory {
  id: string;
  title: string;
  blurb: string;
  subtopics: GrammarSubtopic[];
}

export interface Word {
  id: string;
  word: string;
  pos: string;
  level: Level;
  ipa: string;
  def: string;
  ru: string;
  examples: string[]; // target marked with *asterisks*
  collocations: string[];
  synonyms: string[];
  antonyms: string[];
  formality: 'neutral' | 'formal' | 'informal';
  mistake?: string;
  topicId: string;
}

export interface VocabTopic {
  id: string;
  title: string;
  groupId: string;
  kind: 'topic' | 'phrasal' | 'collocations' | 'confused' | 'formation' | 'idioms' | 'functional';
  level: Level;
  blurb: string;
  discussion: string[];
  counts: TopicCounts;
}

export interface VocabGroup {
  id: string;
  title: string;
  blurb: string;
  topics: VocabTopic[];
}

export interface TopicCounts {
  sourceItems: number;
  questions: number; // runtime-expanded practice questions (unique render variants)
  words?: number;
  byType: Partial<Record<ExerciseType, number>>;
}

export interface TestDef {
  id: string;
  title: string;
  category: 'grammar' | 'vocabulary' | 'mixed';
  level: Level | 'Mixed';
  minutes: number;
  questionIds: string[]; // source ids
  description: string;
}

export interface ContentIndex {
  version: string;
  grammar: GrammarCategory[];
  vocabulary: VocabGroup[];
  tests: TestDef[];
  totals: Record<string, number>;
}

/** Topic payload chunk (lazy loaded) */
export interface TopicChunk {
  topicId: string;
  questions: Question[];
  words?: Word[];
}

export type Response = unknown;

export interface GradeResult {
  correct: boolean;
  /** 0..1 partial score for multi-part questions */
  score: number;
  feedback?: string;
  /** user's answer rendered as text */
  given?: string;
  /** correct answer rendered as text */
  expected?: string;
  /** per-part correctness for multi-part mechanics */
  parts?: boolean[];
}
