import type { RunResult } from "../games/type-or-die/entities/types";
import { storage, type SaveData, type Totals } from "./storageService";

/**
 * Standard typing-speed convention: one "word" = 5 characters.
 * WPM = (characters / 5) / minutes
 */
export function calcWpm(chars: number, ms: number): number {
  if (ms < 1000 || chars <= 0) return 0;
  return Math.round((chars / 5 / (ms / 60000)) * 10) / 10;
}

/** correct keystrokes / all keystrokes. 100% before anything has been typed. */
export function calcAccuracy(correct: number, incorrect: number): number {
  const total = correct + incorrect;
  if (total === 0) return 100;
  return Math.round((correct / total) * 1000) / 10;
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** A run only counts toward WPM records once it has a meaningful sample. */
export function isWpmQualified(run: Pick<RunResult, "words" | "survivalMs">): boolean {
  return run.words >= 8 && run.survivalMs >= 10000;
}

function deltaOf(run: RunResult): Totals {
  return {
    games: 1,
    words: run.words,
    missed: run.missed,
    correctChars: run.correctChars,
    incorrectChars: run.incorrectChars,
    playMs: run.survivalMs,
    bosses: run.bosses,
  };
}

/**
 * Folds a finished run into the lifetime totals + history.
 * If the same session is submitted again (after an extra life), the earlier
 * contribution is replaced, so nothing is ever counted twice.
 * Must be called inside storage.update().
 */
export function applyRunToTotals(d: SaveData, run: RunResult): Totals {
  const delta = deltaOf(run);
  const prev = d.lastRun?.sessionId === run.sessionId ? d.lastRun.delta : null;
  const t = d.totals;
  (Object.keys(delta) as (keyof Totals)[]).forEach((k) => {
    t[k] = Math.max(0, t[k] - (prev ? prev[k] : 0) + delta[k]);
  });

  const entry = {
    sessionId: run.sessionId,
    mode: run.mode,
    difficulty: run.difficulty,
    score: run.score,
    wpm: run.wpm,
    accuracy: run.accuracy,
    date: run.dateISO,
  };
  const idx = d.history.findIndex((h) => h.sessionId === run.sessionId);
  if (idx >= 0) d.history[idx] = entry;
  else d.history.unshift(entry);
  d.history = d.history.slice(0, 20);
  return delta;
}

export interface LifetimeSummary {
  games: number;
  words: number;
  accuracy: number;
  bestWpm: number;
  playMs: number;
}

export function getLifetimeSummary(): LifetimeSummary {
  const d = storage.get();
  return {
    games: d.totals.games,
    words: d.totals.words,
    accuracy: calcAccuracy(d.totals.correctChars, d.totals.incorrectChars),
    bestWpm: d.bestWpm.value,
    playMs: d.totals.playMs,
  };
}
