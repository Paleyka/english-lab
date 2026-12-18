// Generates vocabulary exercises from word entries. Each exercise is a distinct
// mechanic applied to one word (or one set of words) and has its own stable id.
import type { Question, Word, Level } from '../src/types';
import { shuffle, hashString } from '../src/lib/random';

const POS_GROUP = (p: string) => (p.startsWith('phr') ? 'phrasal' : p.split(/[ ,/]/)[0]);

export function blankExample(ex: string): { sentence: string; target: string } | null {
  const m = ex.match(/\*([^*]+)\*/);
  if (!m) return null;
  return { sentence: ex.replace(/\*[^*]+\*/, '___'), target: m[1] };
}

export function plain(ex: string) {
  return ex.replace(/\*/g, '');
}

function q(w: Word, kind: string, topic: string, extra: Partial<Question>): Question {
  const id = `${w.id}:${kind}`;
  return {
    id,
    sourceId: id,
    category: 'vocabulary',
    topic,
    topicId: w.topicId,
    level: w.level,
    difficulty: w.level === 'B1' ? 1 : w.level === 'B2+' ? 3 : 2,
    type: 'multiple_choice',
    instruction: '',
    question: '',
    correctAnswer: '',
    explanation: `${w.word} (${w.pos}): ${w.def}`,
    example: w.examples[0] ? plain(w.examples[0]) : undefined,
    tags: [w.topicId, 'vocabulary', kind],
    wordId: w.id,
    audio: w.word,
    ...extra,
  };
}

function distractorWords(w: Word, pool: Word[], n: number, salt: string): Word[] {
  // never offer the word itself, its synonyms/antonyms or duplicates as distractors
  const banned = new Set([w.word, ...w.synonyms, ...w.antonyms].map((x) => x.toLowerCase()));
  const ok = (x: Word) => x.id !== w.id && !banned.has(x.word.toLowerCase()) && !x.synonyms.some((s) => s.toLowerCase() === w.word.toLowerCase());
  const same = pool.filter((x) => ok(x) && POS_GROUP(x.pos) === POS_GROUP(w.pos));
  const other = pool.filter((x) => ok(x) && !same.includes(x));
  const out: Word[] = [];
  const seen = new Set<string>();
  for (const x of [...shuffle(same, w.id + salt), ...shuffle(other, w.id + salt)]) {
    const k = x.word.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

export function deriveVocab(words: Word[], topic: string, wider: Word[], discussion: string[]): Question[] {
  const out: Question[] = [];
  const pool = words.length >= 6 ? words : [...words, ...wider];
  words.forEach((w, i) => {
    const disc = discussion.length ? discussion[i % discussion.length] : undefined;
    // 1. flashcard
    out.push(q(w, 'flash', topic, { type: 'flashcard', instruction: 'Do you know this word? Flip the card to check.', question: w.word, correctAnswer: w.word, discussion: disc }));
    // 2. definition -> word
    const d3 = distractorWords(w, pool, 3, 'def');
    if (d3.length === 3)
      out.push(
        q(w, 'def2word', topic, {
          type: 'multiple_choice',
          instruction: 'Which word matches the definition?',
          question: w.def,
          options: [w.word, ...d3.map((d) => d.word)],
          correctAnswer: w.word,
          hint: `It is a ${w.pos}${w.word.length > 3 ? ` starting with “${w.word[0]}”` : ''}.`,
          discussion: disc,
        }),
      );
    // 3. contextual gap (choose)
    const b1 = w.examples[0] ? blankExample(w.examples[0]) : null;
    if (b1) {
      const ds = distractorWords(w, pool, 3, 'ctx');
      const opts = ds.map((d) => {
        // reuse the inflected form shape loosely: use the base word of distractors
        return d.word;
      });
      if (opts.length === 3 && !opts.includes(b1.target))
        out.push(
          q(w, 'ctx', topic, {
            type: 'multiple_choice',
            instruction: 'Choose the word that best completes the sentence.',
            question: b1.sentence,
            options: [b1.target, ...opts],
            correctAnswer: b1.target,
            explanation: `“${b1.target}” — ${w.def}`,
            hint: `Meaning: ${w.def}`,
          }),
        );
    }
    // 4. typed gap from 2nd example
    const b2 = w.examples[1] ? blankExample(w.examples[1]) : null;
    if (b2)
      out.push(
        q(w, 'type', topic, {
          type: 'fill_gap',
          instruction: 'Complete the sentence with the correct word. The first letter is given.',
          question: b2.sentence,
          base: `${b2.target[0]}…`,
          correctAnswer: b2.target,
          hint: `Meaning: ${w.def}`,
          explanation: `“${b2.target}” — ${w.def}`,
        }),
      );
    // 5. translation (ru -> en)
    if (w.ru)
      out.push(
        q(w, 'translate', topic, {
          type: 'fill_gap',
          instruction: 'Translate into English.',
          question: `${w.ru} → ___`,
          correctAnswer: w.word,
          acceptable: w.synonyms.filter((s) => !s.includes(' ') || w.word.includes(' ')).slice(0, 0),
          hint: `${w.pos}, ${w.word.length} letters, starts with “${w.word[0]}”`,
          tags: [w.topicId, 'vocabulary', 'translate', 'ru'],
        }),
      );
    // 6. spelling (audio + definition)
    if (!w.word.includes(' ') && w.word.length >= 5)
      out.push(
        q(w, 'spell', topic, {
          type: 'fill_gap',
          instruction: 'Listen and spell the word. Use the definition to help you.',
          question: `${w.def} → ___`,
          correctAnswer: w.word,
          hint: `${w.word[0]}${'_ '.repeat(w.word.length - 2)}${w.word.slice(-1)}`,
          tags: [w.topicId, 'vocabulary', 'spelling'],
        }),
      );
    // 7. collocation builder
    const coll = w.collocations.find((c) => c.toLowerCase().includes(w.word.toLowerCase().split(' ')[0]));
    if (coll) {
      const head = w.word.toLowerCase().split(' ')[0];
      const re = new RegExp(`\\b${head.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*`, 'i');
      const m = coll.match(re);
      if (m) {
        const ds = Array.from(new Set(distractorWords(w, pool, 12, 'coll').map((d) => d.word.split(' ')[0].toLowerCase()))).filter((x) => x !== m[0].toLowerCase()).slice(0, 3);
        if (ds.length === 3)
          out.push(
            q(w, 'coll', topic, {
              type: 'multiple_choice',
              instruction: 'Complete the collocation.',
              question: coll.replace(re, '___'),
              options: [m[0], ...ds],
              correctAnswer: m[0],
              explanation: `Common collocation: “${coll}”. ${w.def}`,
            }),
          );
      }
    }
    // 8. synonym (choose)
    if (w.synonyms.length) {
      const syn = w.synonyms[0];
      const ds = distractorWords(w, pool, 3, 'syn').map((d) => d.word);
      if (ds.length === 3 && !ds.includes(syn))
        out.push(
          q(w, 'syn', topic, {
            type: 'multiple_choice',
            instruction: 'Choose the word or phrase closest in meaning.',
            question: `${w.word}`,
            options: [syn, ...ds],
            correctAnswer: syn,
            explanation: `“${w.word}” ≈ “${syn}”. ${w.def}`,
          }),
        );
    }
    // 9. antonym (choose)
    if (w.antonyms.length) {
      const ant = w.antonyms[0];
      const ds = [...w.synonyms.slice(0, 2), ...distractorWords(w, pool, 3, 'ant').map((d) => d.word)].filter((x) => x !== ant).slice(0, 3);
      if (ds.length === 3)
        out.push(
          q(w, 'ant', topic, {
            type: 'multiple_choice',
            instruction: 'Choose the OPPOSITE meaning.',
            question: `${w.word}`,
            options: [ant, ...ds],
            correctAnswer: ant,
            explanation: `The opposite of “${w.word}” is “${ant}”.`,
          }),
        );
    }
    // 10. replace the highlighted word (synonym in context)
    if (w.synonyms.length && b1) {
      const syn = w.synonyms[0];
      const ds = distractorWords(w, pool, 3, 'rep').map((d) => d.word);
      if (ds.length === 3)
        out.push(
          q(w, 'replace', topic, {
            type: 'multiple_choice',
            instruction: 'Which option can replace the highlighted word with a similar meaning?',
            question: b1.sentence.replace('___', `**${b1.target}**`),
            options: [syn, ...ds],
            correctAnswer: syn,
            explanation: `“${b1.target}” ≈ “${syn}” here.`,
          }),
        );
    }
    // 11. correct/incorrect from typical mistake
    if (w.mistake && w.mistake.includes('→')) {
      const [wrong, right] = w.mistake.split('→').map((x) => x.trim().replace(/^✗\s*/, '').replace(/^✓\s*/, ''));
      const showRight = hashString(w.id) % 2 === 0;
      out.push(
        q(w, 'mistake', topic, {
          type: 'correct_incorrect',
          instruction: 'Is this sentence correct or incorrect?',
          question: showRight ? right : wrong,
          options: ['Correct', 'Incorrect'],
          correctAnswer: showRight ? 'Correct' : 'Incorrect',
          explanation: `Typical mistake: ✗ ${wrong} ✓ ${right}`,
        }),
      );
    }
  });

  // matching sets: 5 words -> definitions
  const ordered = shuffle(words, topic + 'match');
  for (let k = 0; k + 5 <= ordered.length; k += 5) {
    const set = ordered.slice(k, k + 5);
    const id = `${words[0].topicId}:match:${k / 5}`;
    out.push({
      ...q(set[0], `match${k}`, topic, {}),
      id,
      sourceId: id,
      wordId: undefined,
      audio: undefined,
      type: 'matching',
      instruction: 'Match each word to its definition.',
      question: 'Word ↔ definition',
      pairs: set.map((w) => [w.word, w.def] as [string, string]),
      correctAnswer: set.map((w) => w.def),
      explanation: set.map((w) => `${w.word}: ${w.def}`).join(' · '),
    });
  }
  // synonym matching sets
  const withSyn = shuffle(
    words.filter((w) => w.synonyms.length),
    topic + 'synm',
  );
  for (let k = 0; k + 5 <= withSyn.length; k += 5) {
    const set = withSyn.slice(k, k + 5);
    const rights = set.map((w) => w.synonyms[0]);
    if (new Set(rights).size < 5) continue;
    const id = `${words[0].topicId}:synmatch:${k / 5}`;
    out.push({
      ...q(set[0], `synm${k}`, topic, {}),
      id,
      sourceId: id,
      wordId: undefined,
      audio: undefined,
      type: 'matching',
      instruction: 'Match each word to a synonym.',
      question: 'Synonyms',
      pairs: set.map((w) => [w.word, w.synonyms[0]] as [string, string]),
      correctAnswer: rights,
      explanation: set.map((w) => `${w.word} ≈ ${w.synonyms[0]}`).join(' · '),
    });
  }
  // categorise by part of speech
  const byPos: Record<string, string[]> = {};
  for (const w of words) {
    const g = POS_GROUP(w.pos);
    const label = g === 'n' || g === 'noun' ? 'Nouns' : g === 'v' || g === 'verb' ? 'Verbs' : g === 'adj' ? 'Adjectives' : g === 'adv' ? 'Adverbs' : null;
    if (label) (byPos[label] ||= []).push(w.word);
  }
  const posKeys = Object.keys(byPos).filter((k) => byPos[k].length >= 2);
  if (posKeys.length >= 2) {
    const groups: Record<string, string[]> = {};
    posKeys.slice(0, 3).forEach((k) => (groups[k] = shuffle(byPos[k], topic + k).slice(0, 3)));
    const id = `${words[0].topicId}:sortpos`;
    out.push({
      ...q(words[0], 'sortpos', topic, {}),
      id,
      sourceId: id,
      wordId: undefined,
      audio: undefined,
      type: 'sorting',
      instruction: 'Sort the words by part of speech.',
      question: 'Categorise the vocabulary',
      groups,
      correctAnswer: Object.keys(groups),
      explanation: 'Look at the word endings and how each word is used in a sentence.',
    });
  }
  return out;
}

export const levelOf = (s: string): Level => (['B1', 'B1+', 'B2', 'B2+'].includes(s) ? (s as Level) : 'B1');
