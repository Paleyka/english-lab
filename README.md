# English Lab

Interactive English grammar and vocabulary practice for B1–B2 learners (with B2+ challenge material): 18 exercise mechanics, instant feedback, spaced repetition, tests, real progress statistics and a Teacher Mode for online lessons.

- Works without registration — progress is stored in the browser (IndexedDB), with several local student profiles and export/import.
- Works offline after the first visit (installable PWA).
- No paid APIs are needed. The optional AI generator uses your own server endpoint.

See **PROGRESS.md** for the current state and **CONTENT_REPORT.md** for exact content numbers (generated on every build).

## Quick start

```bash
npm install
```

```bash
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run content` | Compile `content-src/` → `src/content/generated/`, validate, write `CONTENT_REPORT.md` |
| `npm run build` | Compile + validate content (fails on errors), type-check, production build to `dist/` |
| `npm test` | Unit tests: normalisation, grading of every mechanic, SRS, import, and a check that every question in the database is answerable |
| `npm run test:e2e` | Browser tests (Playwright/Chromium): every mechanic through the UI, all modes, all pages on desktop and mobile. Run after `npm run build`. Needs `playwright` installed (`npm i -D playwright && npx playwright install chromium`) |
| `npm run validate` | Content validation with warnings listed |

## Deploying

The build is static and uses a relative base path plus hash routing, so `dist/` can be uploaded to **any folder** of an existing site (e.g. `https://example.com/english/`) without server configuration.

- **GitHub Pages**: the workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `main` (enable *Settings → Pages → Source: GitHub Actions*).
- **Any web server / hosting**: run `npm run build` and copy the contents of `dist/` to the target folder.

## Project structure

```
content-src/        authoring sources (grammar/*.ts, grammar-extra/*.ts, vocab/*.ts) — the DSL is documented in content-src/dsl.ts
scripts/            content compiler, vocabulary exercise generator, validator, report
src/engine/         universal exercise runner, results screen, one component per mechanic
src/lib/            grading, answer normalisation, variants, SRS, sessions, sharing, import
src/pages/          Dashboard, Grammar, Vocabulary, Mixed, Quick, Custom, Mistakes, Tests, Progress, Saved, Teacher, AI Generator, Settings
src/store/          Zustand store persisted to IndexedDB (profiles, progress, mistakes, sets)
server/             optional AI endpoint (Node + Anthropic SDK) for the AI Exercise Generator
tests/              unit tests (Vitest) and end-to-end tests (Playwright)
```

## Exercise JSON format

Every item follows one schema (see `src/types.ts`), e.g.

```json
{
  "id": "grammar_pp_001",
  "category": "grammar",
  "topic": "Present Perfect",
  "level": "B1",
  "difficulty": 2,
  "type": "multiple_choice",
  "instruction": "Choose the correct answer.",
  "question": "I _____ this company since 2019.",
  "options": ["work for", "worked for", "have worked for", "am working for"],
  "correctAnswer": "have worked for",
  "explanation": "We use the Present Perfect for situations that started in the past and continue in the present.",
  "hint": "Pay attention to the word 'since'.",
  "example": "She has lived in London since 2018.",
  "discussion": "How long have you lived in your current city?",
  "tags": ["present-perfect", "since", "duration"]
}
```

The same format (or CSV) can be imported in Teacher Mode.

## Optional AI generator server

```bash
cd server && npm install
```

```bash
ANTHROPIC_API_KEY=your-key ALLOWED_ORIGIN=https://your-site.example node server/ai-server.mjs
```

Then enter `https://your-server/generate` in *Settings → AI generator endpoint*. The key never reaches the browser. The server uses Claude with structured JSON output and server-side refusal fallbacks; every generated item is validated again in the app before it can be saved.

## Future: Supabase sync

Progress lives in one Zustand store (`src/store/useStore.ts`) persisted through a single storage adapter. Replacing or mirroring `idbStorage` with a Supabase-backed adapter (plus Supabase Auth) adds cross-device sync without touching the UI.
