// Authoring format for English Lab content. The build script
// (scripts/build-content.ts) compiles these sources into JSON chunks.
//
// Gap items (g):     "She {works|is working|work}(work) in a bank. # explanation ?? hint"
//   - first option = correct; alternatives for the correct answer separated by "/"
//   - "(base)" right after the braces = word to transform (enables typing mode)
//   - leading "!" = challenge item (difficulty 3)
// Context (cd):      "Situation text >> Sentence with {a|b|c}. # explanation"
// Correct/Incorrect (c): "He [work>works] in sales. # explanation"  (no [..] = correct sentence)
// Transformation (t): "Original. | KEYWORD | Frame with ___ here. | answer1/answer2 # explanation"
// Builder (s):       "Correct sentence. ~ Alternative order. # explanation"
// Multi-select (ms): "Question | +correct | wrong | +correct # explanation"
// Odd one out (oo):  "Question | a | *odd | c | d # explanation"
// Meaning (md):      [sentence1, sentence2, meaning1, meaning2, explanation]
// Interactive text (tx): text with {a|b|c} (choose) and {=answer/alt(base)} (type)
// Dialogue (dl):     lines "A: text", gaps as in tx
// Error paragraph (ep): text with [wrong>right] markers

import type { Level, LearnBlock } from '../src/types';

export interface MatchSet {
  title: string;
  pairs: [string, string][];
  expl: string;
}
export interface SortSet {
  title: string;
  groups: Record<string, string[]>;
  expl: string;
}
export interface TextSet {
  title: string;
  text: string;
  expl: string;
}
export interface DialogueSet {
  title: string;
  lines: string[];
  expl: string;
}

export interface ItemBank {
  g?: string[];
  cd?: string[];
  c?: string[];
  t?: string[];
  s?: string[];
  ms?: string[];
  oo?: string[];
  md?: [string, string, string, string, string][];
  mt?: MatchSet[];
  so?: SortSet[];
  tx?: TextSet[];
  dl?: DialogueSet[];
  ep?: TextSet[];
}

export interface GSub extends ItemBank {
  id: string;
  title: string;
  level: Level;
  why?: string; // default explanation
  learn: LearnBlock;
  discuss: string[];
}

export interface GCat {
  id: string;
  title: string;
  blurb: string;
  subs: GSub[];
}

/** word|pos|level|ipa|definition|russian|example1|example2|collocations;..|synonyms;..|antonyms;..|n/f/i|typical mistake */
export type WordLine = string;

export interface VTopic extends ItemBank {
  id: string;
  title: string;
  level: Level;
  blurb: string;
  kind?: 'topic' | 'phrasal' | 'collocations' | 'confused' | 'formation' | 'idioms' | 'functional';
  discuss: string[];
  words: WordLine[];
}

export interface VGroup {
  id: string;
  title: string;
  blurb: string;
  topics: VTopic[];
}

export const sub = (s: GSub) => s;
export const cat = (c: GCat) => c;
export const vtopic = (t: VTopic) => t;
export const vgroup = (g: VGroup) => g;
/** Extra items for existing grammar subtopics (content-src/grammar-extra/*.ts). */
export const extra = (e: Record<string, ItemBank>) => e;
