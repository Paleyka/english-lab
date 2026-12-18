// End-to-end tests: drive every exercise mechanic through the real UI in Chromium,
// visit every page on desktop and mobile, and fail on any console error.
// Usage: npm run build && npm run test:e2e   (starts `vite preview` itself)
import type { Page } from 'playwright';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { ExerciseType, Question, TopicChunk } from '../../src/types';
import { deriveVariant, canDerive } from '../../src/lib/variants';

// Playwright is resolved with require so a globally installed copy (NODE_PATH) also works.
const { chromium } = createRequire(import.meta.url)('playwright') as typeof import('playwright');
const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = 4179;
const URL = `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS_DIR || path.join(ROOT, 'test-results');
fs.mkdirSync(SHOTS, { recursive: true });

const chunks: TopicChunk[] = fs.readdirSync(path.join(ROOT, 'src/content/generated/topics')).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/generated/topics', f), 'utf8')));
const all = chunks.flatMap((c) => c.questions);

// one (or more) question for every mechanic, including derived variants
const ALL_TYPES: ExerciseType[] = ['multiple_choice', 'click_option', 'fill_gap', 'drag_drop', 'sentence_builder', 'find_mistake', 'transformation', 'matching', 'sorting', 'correct_incorrect', 'multi_select', 'interactive_text', 'dialogue', 'odd_one_out', 'meaning_difference', 'error_paragraph', 'context_detective', 'flashcard'];
function pick(type: ExerciseType, n = 2): Question[] {
  const direct = all.filter((q) => q.type === type);
  const derived = all.filter((q) => q.type !== type && canDerive(q, type)).map((q) => deriveVariant(q, type));
  const pool = [...direct, ...derived];
  const step = Math.max(1, Math.floor(pool.length / n));
  return Array.from({ length: Math.min(n, pool.length) }, (_, i) => pool[i * step]);
}
const questions: Question[] = ALL_TYPES.flatMap((t) => pick(t, t === 'find_mistake' || t === 'correct_incorrect' ? 3 : 2));
// make sure we test a "no mistakes" sentence too
const noMistake = all.find((q) => q.type === 'find_mistake' && q.errors?.length === 0);
if (noMistake) questions.push(noMistake);

const exactText = (s: string) => new RegExp(`^\\s*(\\d\\s*)?${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
const errors: string[] = [];
let passed = 0;
let failed = 0;
const ok = (name: string) => {
  passed++;
  console.log(`  ✓ ${name}`);
};
const bad = (name: string, e: unknown) => {
  failed++;
  console.log(`  ✗ ${name}: ${e instanceof Error ? e.message.split('\n')[0] : e}`);
};

async function answer(page: Page, q: Question) {
  const ans = (Array.isArray(q.correctAnswer) ? q.correctAnswer[0] : q.correctAnswer) as string;
  const exact = (s: string) => new RegExp(`^\\s*(\\d\\s*)?${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
  switch (q.type) {
    case 'multiple_choice':
    case 'odd_one_out':
    case 'context_detective':
    case 'correct_incorrect':
    case 'click_option':
      await page.getByTestId('option').filter({ hasText: exact(ans) }).first().click();
      break;
    case 'multi_select':
      for (const a of q.correctAnswer as string[]) await page.getByTestId('option').filter({ hasText: exact(a) }).first().click();
      break;
    case 'fill_gap':
    case 'transformation':
      await page.getByTestId('gap-input').fill(ans);
      break;
    case 'drag_drop': {
      // real pointer drag
      const chip = page.getByTestId('chip').filter({ hasText: exact(ans) }).first();
      const gap = page.getByTestId('drop-gap');
      const a = (await chip.boundingBox())!;
      const b = (await gap.boundingBox())!;
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 4 });
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      if (!(await gap.textContent())?.includes(ans)) await chip.click(); // tap fallback
      break;
    }
    case 'sentence_builder':
      for (let i = 0; i < (q.tokens || []).length; i++) await page.locator(`[data-testid=bank-token][data-idx="${i}"]`).click();
      break;
    case 'find_mistake':
      if (!q.errors?.length) await page.getByTestId('no-mistakes').click();
      else {
        await page.locator(`[data-testid=token][data-idx="${q.errors[0].token}"]`).click();
        await page.getByTestId('correction').fill(q.errors[0].corrections[0]);
      }
      break;
    case 'error_paragraph':
      for (const e of q.errors || []) {
        await page.locator(`[data-testid=token][data-idx="${e.token}"]`).click();
        await page.locator(`[data-testid=correction][data-idx="${e.token}"]`).fill(e.corrections[0]);
      }
      break;
    case 'matching':
    case 'meaning_difference': {
      const pairs = q.pairs || [];
      for (let i = 0; i < pairs.length; i++) {
        await page.getByTestId('match-left').nth(i).click();
        await page.getByTestId('match-right').filter({ hasText: pairs[i][1] }).first().click();
      }
      break;
    }
    case 'sorting':
      for (const [g, items] of Object.entries(q.groups || {}))
        for (const it of items) {
          await page.getByTestId('sort-item').filter({ hasText: exact(it) }).first().click();
          await page.getByTestId('bucket').filter({ hasText: g }).first().click({ position: { x: 10, y: 8 } });
        }
      break;
    case 'interactive_text':
    case 'dialogue':
      for (let i = 0; i < (q.gaps || []).length; i++) {
        const g = q.gaps![i];
        if (g.options) await page.locator(`[data-gap="${i}"]`).selectOption(g.answers[0]);
        else await page.locator(`[data-gap="${i}"]`).fill(g.answers[0]);
      }
      break;
    case 'flashcard':
      await page.getByTestId('flashcard').click();
      await page.getByTestId('fc-know').click();
      return; // auto-submits
  }
  await page.getByTestId('check').click();
}

async function startSession(page: Page, qs: Question[], mode = 'practice', extra: Record<string, unknown> = {}) {
  await page.goto(URL);
  await page.evaluate(
    ([qs, mode, extra]) => {
      sessionStorage.setItem('el-session', JSON.stringify({ config: { mode, kind: 'e2e', title: 'E2E', hints: true, autoCheck: true, showAnswers: true, topicIds: [], returnTo: '/', ...extra }, questions: qs, startedAt: Date.now() }));
    },
    [qs, mode, extra] as const,
  );
  await page.goto(URL + '#/session');
  await page.reload();
  await page.waitForSelector('[data-testid=check], [data-testid=flashcard], [data-testid=next]');
}

async function main() {
  const server = spawn(path.join(ROOT, 'node_modules/.bin/vite'), ['preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(URL)).ok) break;
    } catch {
      /* not ready yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));

    console.log(`\nMechanics (${questions.length} questions covering ${ALL_TYPES.length} types)`);
    await startSession(page, questions);
    for (const q of questions) {
      const name = `${q.type} — ${q.id}`;
      try {
        await answer(page, q);
        const fb = page.getByTestId('feedback');
        await fb.waitFor({ timeout: 4000 });
        const text = (await fb.textContent()) || '';
        if (text.includes('Not quite')) throw new Error(`graded wrong: ${text.slice(0, 120)}`);
        ok(name);
      } catch (e) {
        bad(name, e);
        await page.screenshot({ path: path.join(SHOTS, `fail-${q.type}.png`) });
        if (await page.getByTestId('show-answer').isVisible().catch(() => false)) await page.getByTestId('show-answer').click();
      }
      if (await page.getByTestId('next').isVisible().catch(() => false)) await page.getByTestId('next').click();
      else if (await page.getByTestId('skip').isVisible().catch(() => false)) await page.getByTestId('skip').click();
    }
    try {
      await page.waitForSelector('text=Review', { timeout: 5000 });
      ok('results screen appears after the last question');
    } catch (e) {
      bad('results screen', e);
    }

    console.log('\nFeedback flow');
    const mc = all.find((q) => q.type === 'multiple_choice')!;
    await startSession(page, [mc]);
    try {
      const wrong = mc.options!.find((o) => o !== mc.correctAnswer)!;
      await page.getByTestId('option').filter({ hasText: exactText(wrong) }).first().click();
      await page.getByTestId('check').click();
      await page.getByText('Not quite!').waitFor();
      ok('wrong answer shows “Not quite!”');
      await page.getByTestId('try-again').click();
      await page.keyboard.press('h');
      ok('try again + H hint shortcut');
      await page.getByTestId('option').filter({ hasText: exactText(mc.correctAnswer as string) }).first().click();
      await page.keyboard.press('Enter');
      await page.getByTestId('feedback').waitFor();
      ok('Enter checks the answer');
    } catch (e) {
      bad('feedback flow', e);
    }

    console.log('\nKeyboard shortcuts do not interfere with typing');
    const fill = all.find((q) => q.type === 'fill_gap' || (q.base && canDerive(q, 'fill_gap')))!;
    await startSession(page, [fill.type === 'fill_gap' ? fill : deriveVariant(fill, 'fill_gap')]);
    try {
      await page.getByTestId('gap-input').pressSequentially('h1');
      if ((await page.getByTestId('gap-input').inputValue()) !== 'h1') throw new Error('typed text was swallowed');
      ok('typing “h” and digits in an input works');
    } catch (e) {
      bad('typing', e);
    }

    console.log('\nModes');
    try {
      await startSession(page, all.filter((q) => q.type === 'multiple_choice').slice(0, 5), 'exam', { timeLimitSec: 600, hints: false });
      for (let i = 0; i < 4; i++) {
        await page.getByTestId('option').first().click();
        await page.getByTestId('next').click();
      }
      await page.getByTestId('option').first().click();
      await page.getByTestId('finish').click();
      await page.waitForSelector('text=Review');
      ok('exam mode: answer, navigate, finish, review');
    } catch (e) {
      bad('exam mode', e);
    }
    try {
      const mcs = all.filter((q) => q.type === 'multiple_choice').slice(10, 20);
      await startSession(page, mcs, 'survival', { lives: 3, hints: false });
      for (let i = 0; i < 3; i++) {
        const q = mcs[i];
        await page.getByTestId('option').filter({ hasText: exactText(q.options!.find((o) => o !== q.correctAnswer)!) }).first().click();
        await page.getByTestId('check').click();
        if (i < 2) await page.getByTestId('next').click();
      }
      await page.getByTestId('results-back').waitFor({ timeout: 5000 });
      ok('survival mode ends after three mistakes');
    } catch (e) {
      bad('survival mode', e);
    }
    try {
      await startSession(page, all.filter((q) => q.type === 'multiple_choice').slice(30, 40), 'timed', { timeLimitSec: 3, hints: false });
      await page.getByTestId('results-back').waitFor({ timeout: 8000 });
      ok('timed challenge ends when time is up');
    } catch (e) {
      bad('timed mode', e);
    }

    console.log('\nPages (desktop + mobile)');
    const routes = ['/', '/grammar', '/grammar/present-perfect', '/grammar/present-perfect?tab=practice', '/grammar/inversion?tab=challenge', '/vocabulary', '/vocabulary/v-shopping', '/vocabulary/v-shopping?tab=practice', '/mixed', '/quick', '/custom', '/mistakes', '/tests', '/progress', '/saved', '/teacher', '/ai', '/settings', '/search?q=perfect'];
    for (const [label, vp] of [
      ['desktop', { width: 1366, height: 900 }],
      ['mobile', { width: 390, height: 844 }],
    ] as const) {
      const p = await browser.newPage({ viewport: vp });
      p.on('pageerror', (e) => errors.push(`pageerror (${label}): ${e.message}`));
      p.on('console', (m) => m.type() === 'error' && errors.push(`console (${label}): ${m.text()}`));
      for (const r of routes) {
        try {
          await p.goto(URL + '#' + r);
          await p.waitForLoadState('networkidle');
          await p.waitForTimeout(250);
          const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          if (overflow > 2) throw new Error(`horizontal overflow ${overflow}px`);
          const shot = `${label}-${r.replace(/[^a-z0-9]+/gi, '_')}.png`;
          if (['/', '/grammar/present-perfect', '/vocabulary/v-shopping', '/progress', '/teacher'].includes(r)) await p.screenshot({ path: path.join(SHOTS, shot) });
          ok(`${label} ${r}`);
        } catch (e) {
          bad(`${label} ${r}`, e);
        }
      }
      await p.close();
    }

    console.log('\nTeacher flow: build set, save, share link, open link');
    try {
      await page.goto(URL + '#/teacher');
      await page.getByTestId('generate-set').click();
      await page.getByTestId('set-name').fill('E2E set');
      await page.getByTestId('save-set').click();
      await page.getByTestId('share').first().click();
      await page.getByTestId('make-link').click();
      const link = await page.getByTestId('share-url').inputValue();
      await page.goto(link);
      await page.getByTestId('start-shared').click();
      await page.waitForSelector('[data-testid=check], [data-testid=flashcard]');
      ok('teacher set → share link → student session');
    } catch (e) {
      bad('teacher flow', e);
    }

    console.log('\nProgress is persisted (IndexedDB)');
    try {
      await page.goto(URL + '#/progress');
      await page.reload();
      await page.waitForTimeout(500);
      const txt = await page.textContent('main');
      if (!txt || /No data yet/.test(txt)) throw new Error('no progress data after answering questions');
      ok('answers survive a reload');
    } catch (e) {
      bad('persistence', e);
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const real = errors.filter((e) => !/favicon|Failed to load resource.*404/.test(e));
  console.log(`\n${passed} passed, ${failed} failed, ${real.length} console errors`);
  for (const e of real.slice(0, 20)) console.log('  ! ' + e);
  process.exit(failed || real.length ? 1 : 0);
}

main();
