import { DEFAULT_THEME_ID } from "../games/type-or-die/config/themes";
import type { DifficultyId } from "../games/type-or-die/config/difficulty";
import type { ModeId } from "../games/type-or-die/config/modes";

const KEY = "type-or-die:v1";

export interface BestRecord {
  score: number;
  wpm: number;
  accuracy: number;
  maxCombo: number;
  words: number;
  wave: number;
  date: string;
}

export interface Totals {
  games: number;
  words: number;
  missed: number;
  correctChars: number;
  incorrectChars: number;
  playMs: number;
  bosses: number;
}

export interface DailyRecord {
  score: number;
  wpm: number;
  accuracy: number;
  completed: boolean;
  attempts: number;
  date: string;
}

export interface HistoryEntry {
  sessionId: string;
  mode: ModeId;
  difficulty: DifficultyId;
  score: number;
  wpm: number;
  accuracy: number;
  date: string;
}

export interface LastRun {
  sessionId: string;
  delta: Totals;
  prevBest: BestRecord | null;
  prevBestWpm: number;
  prevDaily: DailyRecord | null;
}

export interface SaveData {
  version: 1;
  settings: {
    muted: boolean;
    mode: ModeId;
    difficulty: DifficultyId;
    theme: string;
    seenIntro: boolean;
  };
  bests: Record<string, BestRecord>;
  bestWpm: { value: number; date: string };
  totals: Totals;
  history: HistoryEntry[];
  achievements: Record<string, string>;
  daily: Record<string, DailyRecord>;
  lastRun: LastRun | null;
}

export const emptyTotals = (): Totals => ({
  games: 0,
  words: 0,
  missed: 0,
  correctChars: 0,
  incorrectChars: 0,
  playMs: 0,
  bosses: 0,
});

const defaults = (): SaveData => ({
  version: 1,
  settings: { muted: false, mode: "classic", difficulty: "normal", theme: DEFAULT_THEME_ID, seenIntro: false },
  bests: {},
  bestWpm: { value: 0, date: "" },
  totals: emptyTotals(),
  history: [],
  achievements: {},
  daily: {},
  lastRun: null,
});

let cache: SaveData | null = null;

function load(): SaveData {
  const base = defaults();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<SaveData>;
    if (!p || typeof p !== "object") return base;
    return {
      version: 1,
      settings: { ...base.settings, ...(p.settings ?? {}) },
      bests: p.bests && typeof p.bests === "object" ? p.bests : {},
      bestWpm: { ...base.bestWpm, ...(p.bestWpm ?? {}) },
      totals: { ...base.totals, ...(p.totals ?? {}) },
      history: Array.isArray(p.history) ? p.history : [],
      achievements: p.achievements && typeof p.achievements === "object" ? p.achievements : {},
      daily: p.daily && typeof p.daily === "object" ? p.daily : {},
      lastRun: p.lastRun ?? null,
    };
  } catch {
    return base; // corrupted or unavailable storage: start fresh, never crash
  }
}

function persist(data: SaveData): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full / blocked (private mode): progress lives in memory only */
  }
}

export const storage = {
  get(): SaveData {
    if (!cache) cache = load();
    return cache;
  },
  /** Mutate the save data and persist it. */
  update(fn: (d: SaveData) => void): SaveData {
    const d = storage.get();
    fn(d);
    persist(d);
    return d;
  },
  reset(): void {
    cache = defaults();
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

export const bestKey = (mode: ModeId, difficulty: DifficultyId): string => `${mode}:${difficulty}`;
