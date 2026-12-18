import {
  DAILY_BOSS_HP,
  DAILY_MODIFIERS,
  DAILY_SCRIPT_LENGTH,
  type DailyModifier,
} from "../config/daily";
import { BOSSES } from "../config/bosses";
import type { DifficultyConfig } from "../config/difficulty";
import type { SpawnSpec } from "../entities/types";
import { createRng } from "./rng";
import { SpecFactory } from "./SpecFactory";
import { WordGenerator } from "./WordGenerator";

export interface DailyChallenge {
  key: string;
  modifier: DailyModifier;
  /** Fixed list of spawns - identical for everybody on the same UTC date. */
  script: SpawnSpec[];
  bossIndex: number;
  bossPhrases: string[];
  /** Seed for anything that has to be drawn live (boss minions). */
  liveSeed: string;
}

/**
 * Deterministic: the same `dateKey` always yields the same challenge, because
 * everything is drawn from a PRNG seeded with the date.
 */
export function buildDailyChallenge(
  dateKey: string,
  diff: DifficultyConfig,
  wordsPerWave: number,
): DailyChallenge {
  const seed = `type-or-die:${dateKey}`;
  const rng = createRng(seed);
  const gen = new WordGenerator(rng);
  const modifier = DAILY_MODIFIERS[Math.floor(rng() * DAILY_MODIFIERS.length)];
  const factory = new SpecFactory(gen, rng, diff, modifier);

  const script: SpawnSpec[] = [];
  for (let i = 0; i < DAILY_SCRIPT_LENGTH; i++) {
    const level = 1 + Math.floor(i / wordsPerWave) + (i % wordsPerWave) / wordsPerWave;
    // Approximates "letters currently on screen" with the last three spawns.
    const avoid = new Set(script.slice(-3).map((s) => s.word[0]));
    script.push(factory.create(level, avoid));
  }

  const bossIndex = Math.floor(rng() * BOSSES.length);
  const bossPhrases = gen.sentences(DAILY_BOSS_HP, Math.min(5, diff.sentenceTier + 1));
  return { key: dateKey, modifier, script, bossIndex, bossPhrases, liveSeed: `${seed}:live` };
}
