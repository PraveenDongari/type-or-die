import {
  ACHIEVEMENTS,
  type AchievementContext,
  type AchievementDef,
} from "../games/type-or-die/config/achievements";
import type { DifficultyId } from "../games/type-or-die/config/difficulty";
import type { ModeId } from "../games/type-or-die/config/modes";
import { THEMES, type ThemeDef } from "../games/type-or-die/config/themes";
import { storage } from "./storageService";

export interface RunLike {
  mode: ModeId;
  difficulty: DifficultyId;
  score: number;
  wpm: number;
  accuracy: number;
  words: number;
  errors: number;
  maxCombo: number;
  wave: number;
  bosses: number;
  survivalMs: number;
  completed: boolean;
}

/**
 * Checks every achievement against a run (live or final) and persists any
 * newly unlocked ones. Returns only the ones unlocked by this call.
 *
 * Lifetime totals only include a run once it has been saved, so for live
 * checks the in-progress run is added on top.
 */
export function evaluateAchievements(run: RunLike, final: boolean): AchievementDef[] {
  const d = storage.get();
  const ctx: AchievementContext = {
    ...run,
    final,
    lifetimeWords: d.totals.words + (final ? 0 : run.words),
    lifetimeBosses: d.totals.bosses + (final ? 0 : run.bosses),
  };
  const fresh = ACHIEVEMENTS.filter((a) => !d.achievements[a.id] && a.test(ctx));
  if (fresh.length > 0) {
    const stamp = new Date().toISOString();
    storage.update((s) => {
      for (const a of fresh) s.achievements[a.id] = stamp;
    });
  }
  return fresh;
}

export function isUnlocked(id: string): boolean {
  return !!storage.get().achievements[id];
}

export function unlockedCount(): number {
  return Object.keys(storage.get().achievements).length;
}

export function isThemeUnlocked(theme: ThemeDef): boolean {
  return !theme.unlockedBy || isUnlocked(theme.unlockedBy);
}

export function themesUnlockedBy(achievementId: string): ThemeDef[] {
  return THEMES.filter((t) => t.unlockedBy === achievementId);
}
