# PROGRESS — English Lab

Actual state of the project. Content numbers come from `CONTENT_REPORT.md`, which is regenerated on every build.

## Stage 1 — done

### Platform
- React 19 + TypeScript + Vite 8, Tailwind CSS 4, Framer Motion, Lucide, Zustand, IndexedDB (`idb-keyval`), Recharts, DnD Kit.
- **Universal exercise engine** (`src/engine`): one renderer per mechanic, registered in `registry.tsx`; one grader per mechanic in `src/lib/grade.ts`. New exercises need only JSON. Authored gap items are automatically playable as multiple choice, tap-in-sentence, typing, drag & drop, correct/incorrect and find-the-mistake (`src/lib/variants.ts`).
- **18 mechanics + timed challenge**: multiple choice, click the option, fill the gap, drag & drop (pointer, touch, keyboard and tap), sentence builder (sortable), find the mistake (with “No mistakes”), sentence transformation, matching, sorting, correct/incorrect, choose all correct, interactive text, dialogue completion, odd one out, meaning differences, error-correction paragraph, context detective, flashcards; timed challenge mode.
- **Answer checking**: case, spacing, typographic apostrophes, punctuation, contractions in both directions, British/American spelling; several accepted answers per item; self-assessment (“My answer is also correct”) for free typing.
- **Feedback**: green/red states, micro-animations, explanation, “Not quite!” with the learner’s answer, try again, hint, show answer, full correct sentence, extra example; Explain (rule + teacher note) and Discuss buttons.
- **Modes**: standard practice, Quick (5–50), Mixed (any topics), Endless (weak topics first), Exam (timer, no hints, navigation, review at the end), Survival (3 lives), Daily Challenge, Mistakes Review, Custom (level, topics, types, count, time limit, difficulty, hints, grammar/vocabulary ratio), Timed (60/90/180 s).
- **Spaced repetition** (`src/lib/srs.ts`): statuses New / Learning / Practising / Familiar / Mastered / Needs Review, intervals 1/3/7/14/30 days, shorter intervals after repeated mistakes, no back-to-back repeats.
- **Dashboard** with real data only: greeting, continue learning, daily challenge, daily goal ring, streak, grammar and vocabulary progress, recommendations, weakest topics, words to review, recent mistakes, recent activity, quick practice.
- **Progress**: questions answered, accuracy, first-try vs after-hint answers, words learned, time on platform, average answer time, daily charts, activity calendar, status donut, strengths / weaknesses, accuracy by mechanic, progress by topic, frequent mistakes, records, test history.
- **Teacher Mode**: build a set from several topics/types/difficulty, reorder/remove, save; present one question full-screen with big text, manual reveal, auto-check off, hidden answers, shuffle questions/options, jump to any question; homework and share links (the whole set is encoded in the link, no server needed); printable worksheet and separate answer key (browser “Save as PDF”); write your own exercises; import JSON/CSV with validation.
- **AI Exercise Generator**: form (category, topic, level, number, types, context, difficulty, target vocabulary, BrE/AmE, free request) → secure server endpoint (`server/ai-server.mjs`, key stays on the server, structured JSON output) → validation → preview → edit → save as set. Works without a server via “copy prompt / paste JSON”.
- Multiple local student profiles, export/import progress, light/dark/system theme, text size, Russian translation toggle, browser text-to-speech pronunciation (BrE/AmE), search across topics and words.
- PWA (installable, offline after first visit — all content chunks are precached), lazy-loaded topic chunks, HashRouter + relative base so it runs from any sub-folder.
- **Quality gates**: `npm run build` refuses to build if the content validator finds errors (duplicates, missing answers, answers not among options, duplicate options, broken markers, bad gaps…). `npm test` checks that every authored question and every derived variant is answerable by its own key and that every distractor is graded wrong. `npm run test:e2e` drives all mechanics, all modes and all pages in Chromium on desktop and mobile (87 checks, 0 console errors in the last run).

### Content (see CONTENT_REPORT.md for exact, per-topic numbers)
- 15 grammar categories, 168 subtopics (B1, B1+, B2 and B2+ Challenge), each with Learn (summary, forms, uses, examples, typical mistakes, comparisons, tables, timelines for tenses, teacher notes), Practice, Challenge, Test (20 questions) and Review.
- 2,208 authored grammar items → 9,647 playable exercises.
- 17 thematic vocabulary topics + phrasal verbs (3 sets), collocations (2 sets), commonly confused words (all 13 requested pairs), word formation, idioms, functional English — 554 lexical units with CEFR level, IPA, audio, part of speech, definition, Russian translation, two examples, collocations, synonyms, antonyms, typical mistakes and register.
- 50 fixed full tests, 10 interactive texts (120–250 words), 544 discussion questions.

## Stage 2 — done (vocabulary volume)

- **90 thematic vocabulary topics** (was 17) across everyday life, people, work, business, society, technology, psychology, nature and culture. Every word has CEFR level, IPA, part of speech, definition, Russian translation, two examples, collocations, synonyms/antonyms where they exist, register and, where useful, a typical mistake.
- **306 unique phrasal verbs** in 11 sets (work & study, everyday life, relationships, travel, money, communication, problems, feelings & health, time & plans, home, business).
- **509 unique collocations** in 15 sets (make, do & have, take/give/pay, get/keep/break/catch, adjective + noun, money, communication, time & daily life, environment & society, study & research, health & emotions, travel & leisure, work & careers, food & shopping, plus the original sets).
- **3,096 lexical units** (unique per topic), 2,741 distinct words and expressions overall.
- **23,789 vocabulary exercises** (each word × several mechanics + authored items); 35,029 playable exercises in total.
- Validator: 0 errors, 0 warnings. Unit tests: 19/19 passed.

## Stage 3 — done (grammar depth)

- **Every one of the 168 grammar subtopics now has at least 60 authored items** (average 62.6; was 9–30). Each subtopic received gap-fill items with typing base forms where useful, error-correction items, key-word transformations, sentence-builder items and an interactive text.
- **10,525 authored grammar items** (was 2,208) → **50,997 playable grammar exercises** after automatic variants (multiple choice, tap-in-sentence, typing, drag & drop, correct/incorrect, find the mistake).
- **173 interactive texts** (was 10), 100–250 words each, one per subtopic group plus the originals.
- Content lives in `content-src/grammar-extra/*.ts` and is merged into the existing subtopics by id (`extra({ subtopicId: { g, c, t, s, tx, … } })`); an unknown id is a build error.
- Distractors were reviewed so that a “wrong” option is never also acceptable (e.g. Past Simple vs Past Perfect after *because*, *each/every* with a singular noun, *try doing / try to do*, BrE/AmE prepositions such as *at/on the weekend*).
- Validator got a new rule: a gap item may contain only one `{…}` gap. It found three published items with a second, unparsed gap; they were fixed.
- Checks: validator 0 errors / 0 warnings, unit tests 19/19, production build OK, end-to-end 87/87 with 0 console errors.

## What is still missing against the full brief

| Area | Now | Target | Gap |
|---|---:|---:|---:|
| Distinct words overall (no repeats across topics) | 2,741 | 3,000 | 259 (per-topic count 3,096 meets the target) |

Every other number in the brief is met; see `CONTENT_REPORT.md`.

## Next stages

1. **Stage 4 — sync (optional)**: Supabase adapter. The store is already isolated in `src/store/useStore.ts` and persisted through a single storage adapter (`idbStorage`); adding a Supabase-backed storage plus auth is a drop-in change. Homework results could then be returned to the teacher.
2. **Stage 5 — polish**: recorded audio for the most frequent words (currently browser speech synthesis), more illustrations, ~260 more distinct words, translations of explanations (optional).

## How to add content
1. Edit or add a file in `content-src/grammar/`, `content-src/grammar-extra/` (extra items for existing subtopics) or `content-src/vocab/` (format documented at the top of `content-src/dsl.ts`).
2. `npm run content` — compiles to `src/content/generated/**`, validates, regenerates `CONTENT_REPORT.md`.
3. `npm test && npm run build && npm run test:e2e`.
