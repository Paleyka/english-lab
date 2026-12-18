import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import type { Question } from '../types';
import { review, type SrsRecord } from '../lib/srs';
import { todayKey, uid } from '../lib/random';

export interface QStat {
  a: number; // attempts (answered questions)
  c: number; // correct (final)
  first: number; // correct on first try without hint
  hinted: number;
  last: number;
  lastCorrect: boolean;
}

export interface Attempt {
  qid: string;
  sid: string;
  topicId: string;
  cat: 'grammar' | 'vocabulary';
  type: string;
  correct: boolean;
  firstTry: boolean;
  hinted: boolean;
  ms: number;
  t: number;
  given?: string;
}

export interface MistakeRec {
  qid: string; // variant id (exact mechanic)
  sid: string;
  topicId: string;
  at: number;
  count: number;
  given?: string;
}

export interface SessionRec {
  id: string;
  kind: string;
  title: string;
  at: number;
  total: number;
  correct: number;
  firstTry: number;
  ms: number;
  topicIds: string[];
  testId?: string;
}

export interface DayRec {
  answered: number;
  correct: number;
  seconds: number;
}

export interface Collection {
  id: string;
  name: string;
  createdAt: number;
  questionIds: string[]; // variant ids or custom ids
  homework?: { due?: string; note?: string };
  settings?: { shuffle?: boolean; shuffleOptions?: boolean };
}

export interface Settings {
  dailyGoal: number;
  showRu: boolean;
  theme: 'light' | 'dark' | 'system';
  fontScale: number;
  variety: 'BrE' | 'AmE';
  sounds: boolean;
  aiEndpoint: string;
}

export interface Profile {
  id: string;
  name: string;
  createdAt: number;
  settings: Settings;
  qstats: Record<string, QStat>;
  srs: Record<string, SrsRecord>;
  mistakes: Record<string, MistakeRec>;
  bookmarks: string[];
  attempts: Attempt[];
  days: Record<string, DayRec>;
  sessions: SessionRec[];
  lastTopic?: { id: string; cat: 'grammar' | 'vocabulary'; title: string };
  records: { bestStreak: number; survival: number; timed: Record<string, number>; longestDayStreak: number };
  collections: Collection[];
  custom: Question[];
}

export const defaultSettings: Settings = {
  dailyGoal: 20,
  showRu: true,
  theme: 'system',
  fontScale: 1,
  variety: 'BrE',
  sounds: true,
  aiEndpoint: '',
};

export function newProfile(name: string): Profile {
  return {
    id: uid('p'),
    name,
    createdAt: Date.now(),
    settings: { ...defaultSettings },
    qstats: {},
    srs: {},
    mistakes: {},
    bookmarks: [],
    attempts: [],
    days: {},
    sessions: [],
    records: { bestStreak: 0, survival: 0, timed: {}, longestDayStreak: 0 },
    collections: [],
    custom: [],
  };
}

export interface AnswerEvent {
  q: Question;
  correct: boolean;
  firstTry: boolean;
  hinted: boolean;
  ms: number;
  given?: string;
}

interface State {
  profiles: Record<string, Profile>;
  activeId: string;
  hydrated: boolean;
  // actions
  profile: () => Profile;
  update: (fn: (p: Profile) => void) => void;
  recordAnswer: (e: AnswerEvent) => void;
  recordSession: (s: Omit<SessionRec, 'id' | 'at'>) => void;
  toggleBookmark: (qid: string) => void;
  resolveMistake: (qid: string) => void;
  addProfile: (name: string) => string;
  switchProfile: (id: string) => void;
  renameProfile: (id: string, name: string) => void;
  deleteProfile: (id: string) => void;
  importProfile: (p: Profile) => void;
  setSettings: (s: Partial<Settings>) => void;
  addSeconds: (sec: number) => void;
}

const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet(name)) ?? null,
  setItem: async (name, value) => idbSet(name, value),
  removeItem: async (name) => idbDel(name),
};

const first = newProfile('Student');

function produce(p: Profile, fn: (p: Profile) => void): Profile {
  const copy: Profile = structuredClone(p);
  fn(copy);
  return copy;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      profiles: { [first.id]: first },
      activeId: first.id,
      hydrated: false,
      profile: () => get().profiles[get().activeId] || Object.values(get().profiles)[0],
      update: (fn) => {
        const p = get().profile();
        set({ profiles: { ...get().profiles, [p.id]: produce(p, fn) } });
      },
      recordAnswer: ({ q, correct, firstTry, hinted, ms, given }) => {
        get().update((p) => {
          const now = Date.now();
          const st = p.qstats[q.id] || { a: 0, c: 0, first: 0, hinted: 0, last: 0, lastCorrect: false };
          st.a++;
          if (correct) st.c++;
          if (correct && firstTry && !hinted) st.first++;
          if (hinted) st.hinted++;
          st.last = now;
          st.lastCorrect = correct;
          p.qstats[q.id] = st;
          // SRS on the learning unit: word (vocab) or subtopic (grammar), plus the item itself
          const unit = q.wordId || q.topicId;
          const good = correct && firstTry && !hinted;
          p.srs[unit] = review(p.srs[unit], good, now);
          p.srs['q:' + q.sourceId] = review(p.srs['q:' + q.sourceId], good, now);
          if (!good) {
            const m = p.mistakes[q.id];
            p.mistakes[q.id] = { qid: q.id, sid: q.sourceId, topicId: q.topicId, at: now, count: (m?.count || 0) + 1, given };
          } else if (p.mistakes[q.id] && correct) {
            delete p.mistakes[q.id];
          }
          p.attempts.push({ qid: q.id, sid: q.sourceId, topicId: q.topicId, cat: q.category, type: q.type, correct, firstTry, hinted, ms, t: now, given });
          if (p.attempts.length > 4000) p.attempts = p.attempts.slice(-4000);
          const d = todayKey();
          const day = p.days[d] || { answered: 0, correct: 0, seconds: 0 };
          day.answered++;
          if (correct) day.correct++;
          p.days[d] = day;
          // streaks
          const s = streakDays(p.days);
          if (s > p.records.longestDayStreak) p.records.longestDayStreak = s;
        });
      },
      recordSession: (s) =>
        get().update((p) => {
          p.sessions.unshift({ ...s, id: uid('s'), at: Date.now() });
          if (p.sessions.length > 400) p.sessions.length = 400;
        }),
      toggleBookmark: (qid) =>
        get().update((p) => {
          p.bookmarks = p.bookmarks.includes(qid) ? p.bookmarks.filter((x) => x !== qid) : [qid, ...p.bookmarks];
        }),
      resolveMistake: (qid) => get().update((p) => void delete p.mistakes[qid]),
      addProfile: (name) => {
        const p = newProfile(name);
        set({ profiles: { ...get().profiles, [p.id]: p }, activeId: p.id });
        return p.id;
      },
      switchProfile: (id) => set({ activeId: id }),
      renameProfile: (id, name) => set({ profiles: { ...get().profiles, [id]: { ...get().profiles[id], name } } }),
      deleteProfile: (id) => {
        const rest = { ...get().profiles };
        delete rest[id];
        if (Object.keys(rest).length === 0) {
          const p = newProfile('Student');
          rest[p.id] = p;
        }
        set({ profiles: rest, activeId: get().activeId === id ? Object.keys(rest)[0] : get().activeId });
      },
      importProfile: (p) => {
        const id = get().profiles[p.id] ? uid('p') : p.id;
        const merged: Profile = { ...newProfile(p.name), ...p, id, settings: { ...defaultSettings, ...p.settings } };
        set({ profiles: { ...get().profiles, [id]: merged }, activeId: id });
      },
      setSettings: (s) => get().update((p) => void (p.settings = { ...p.settings, ...s })),
      addSeconds: (sec) =>
        get().update((p) => {
          const d = todayKey();
          const day = p.days[d] || { answered: 0, correct: 0, seconds: 0 };
          day.seconds += sec;
          p.days[d] = day;
        }),
    }),
    {
      name: 'english-lab-v1',
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({ profiles: s.profiles, activeId: s.activeId }) as unknown as State,
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

export function useProfile(): Profile {
  return useStore((s) => s.profiles[s.activeId] || Object.values(s.profiles)[0]);
}

/** Consecutive days (ending today or yesterday) with at least one answer. */
export function streakDays(days: Record<string, DayRec>): number {
  let n = 0;
  const d = new Date();
  if (!days[todayKey(d)]?.answered) d.setDate(d.getDate() - 1);
  while (days[todayKey(d)]?.answered) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
