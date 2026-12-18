// Spaced repetition (Leitner-style boxes with 1/3/7/14/30 day intervals).

export const INTERVALS_DAYS = [0, 1, 3, 7, 14, 30];
const DAY = 86_400_000;

export interface SrsRecord {
  box: number; // 0..5
  due: number; // timestamp
  seen: number;
  correct: number;
  wrong: number;
  lapses: number; // recent consecutive mistakes
  last: number;
}

export type SrsStatus = 'New' | 'Learning' | 'Practising' | 'Familiar' | 'Mastered' | 'Needs Review';

export const STATUS_ORDER: SrsStatus[] = ['New', 'Learning', 'Practising', 'Familiar', 'Mastered', 'Needs Review'];

export function emptySrs(): SrsRecord {
  return { box: 0, due: 0, seen: 0, correct: 0, wrong: 0, lapses: 0, last: 0 };
}

/** Update a record after an answer. Repeated mistakes shrink the interval. */
export function review(rec: SrsRecord | undefined, correct: boolean, now = Date.now()): SrsRecord {
  const r = { ...(rec || emptySrs()) };
  r.seen++;
  r.last = now;
  if (correct) {
    r.correct++;
    r.lapses = 0;
    // promote at most one box per day to avoid cramming to "Mastered"
    if (r.due <= now || r.box === 0) r.box = Math.min(5, r.box + 1);
    r.due = now + INTERVALS_DAYS[r.box] * DAY;
  } else {
    r.wrong++;
    r.lapses++;
    r.box = Math.max(0, r.box - (r.lapses >= 2 ? 2 : 1));
    // repeated mistakes → review again very soon (10 min, then same session)
    r.due = now + (r.lapses >= 2 ? 5 * 60_000 : 10 * 60_000);
  }
  return r;
}

export function status(rec: SrsRecord | undefined, now = Date.now()): SrsStatus {
  if (!rec || rec.seen === 0) return 'New';
  if (rec.lapses > 0 || (rec.box >= 2 && rec.due < now - DAY)) return 'Needs Review';
  if (rec.box <= 1) return 'Learning';
  if (rec.box <= 2) return 'Practising';
  if (rec.box <= 4) return 'Familiar';
  return 'Mastered';
}

export function isDue(rec: SrsRecord | undefined, now = Date.now()): boolean {
  return !!rec && rec.seen > 0 && rec.due <= now;
}

/** Weight for picking: weak / due items are more likely. */
export function weakness(rec: SrsRecord | undefined, now = Date.now()): number {
  if (!rec || rec.seen === 0) return 1;
  let w = 1 + rec.lapses * 2 + rec.wrong / Math.max(1, rec.seen);
  if (rec.due <= now) w += 1.5;
  w -= rec.box * 0.15;
  return Math.max(0.15, w);
}
