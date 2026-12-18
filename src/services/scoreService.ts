import type { DifficultyId } from "../games/type-or-die/config/difficulty";
import type { ModeId } from "../games/type-or-die/config/modes";
import type { RunResult } from "../games/type-or-die/entities/types";
import { applyRunToTotals, isWpmQualified } from "./statisticsService";
import { bestKey, storage, type BestRecord, type DailyRecord } from "./storageService";

export interface RunSummary {
  /** Score beat the previous personal best for this mode + difficulty. */
  isNewBest: boolean;
  /** First ever recorded run for this mode + difficulty. */
  isFirst: boolean;
  prevBestScore: number | null;
  prevBestWpm: number | null;
  scoreDelta: number | null;
  wpmDelta: number | null;
  bestScore: number;
  bestWpm: number;
  isNewBestWpm: boolean;
  daily: { attempts: number; bestToday: number; previousBest: number | null } | null;
}

/**
 * Persists a finished run and compares it with the previous personal best.
 * Comparison is always against the best *before* this session, so an
 * extra-life continuation never "beats" its own earlier state.
 */
export function submitRun(run: RunResult): RunSummary {
  let summary!: RunSummary;
  storage.update((d) => {
    const key = bestKey(run.mode, run.difficulty);
    const same = d.lastRun?.sessionId === run.sessionId ? d.lastRun : null;

    const prevBest: BestRecord | null = same ? same.prevBest : (d.bests[key] ?? null);
    const prevBestWpm = same ? same.prevBestWpm : d.bestWpm.value;
    const prevDaily: DailyRecord | null = same ? same.prevDaily : run.dailyKey ? (d.daily[run.dailyKey] ?? null) : null;

    const wpmOk = isWpmQualified(run);
    const runWpm = wpmOk ? run.wpm : 0;

    // ---- best record for this mode + difficulty
    const cur = d.bests[key];
    const next: BestRecord = {
      score: Math.max(cur?.score ?? 0, run.score),
      wpm: Math.max(cur?.wpm ?? 0, runWpm),
      accuracy: Math.max(cur?.accuracy ?? 0, run.words >= 8 ? run.accuracy : 0),
      maxCombo: Math.max(cur?.maxCombo ?? 0, run.maxCombo),
      words: Math.max(cur?.words ?? 0, run.words),
      wave: Math.max(cur?.wave ?? 0, run.wave),
      date: !cur || run.score > cur.score ? run.dateISO : cur.date,
    };
    d.bests[key] = next;

    // ---- global best WPM
    if (runWpm > d.bestWpm.value) d.bestWpm = { value: runWpm, date: run.dateISO };

    // ---- daily
    let daily: RunSummary["daily"] = null;
    if (run.dailyKey) {
      const rec = d.daily[run.dailyKey];
      const attempts = same ? (rec?.attempts ?? 1) : (rec?.attempts ?? 0) + 1;
      const better = !rec || run.score >= rec.score;
      d.daily[run.dailyKey] = {
        score: Math.max(rec?.score ?? 0, run.score),
        wpm: better ? run.wpm : rec.wpm,
        accuracy: better ? run.accuracy : rec.accuracy,
        completed: (rec?.completed ?? false) || run.completed,
        attempts,
        date: run.dateISO,
      };
      daily = {
        attempts,
        bestToday: d.daily[run.dailyKey].score,
        previousBest: prevDaily ? prevDaily.score : null,
      };
      // keep only the last 30 days
      const keys = Object.keys(d.daily).sort();
      while (keys.length > 30) delete d.daily[keys.shift() as string];
    }

    const delta = applyRunToTotals(d, run);
    d.lastRun = { sessionId: run.sessionId, delta, prevBest, prevBestWpm, prevDaily };

    const prevScore = prevBest ? prevBest.score : null;
    summary = {
      isNewBest: run.score > 0 && run.score > (prevScore ?? 0),
      isFirst: !prevBest,
      prevBestScore: prevScore,
      prevBestWpm: prevBest ? prevBest.wpm : null,
      scoreDelta: prevScore === null ? null : run.score - prevScore,
      wpmDelta: prevBest && wpmOk ? Math.round((run.wpm - prevBest.wpm) * 10) / 10 : null,
      bestScore: next.score,
      bestWpm: next.wpm,
      isNewBestWpm: wpmOk && run.wpm > (prevBest?.wpm ?? 0) && !!prevBest,
      daily,
    };
  });
  return summary;
}

export function getBest(mode: ModeId, difficulty: DifficultyId): BestRecord | null {
  return storage.get().bests[bestKey(mode, difficulty)] ?? null;
}

export function getBestWpm(): number {
  return storage.get().bestWpm.value;
}

export function getDailyRecord(key: string): DailyRecord | null {
  return storage.get().daily[key] ?? null;
}
