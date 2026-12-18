import type { DifficultyId } from "./difficulty";

export type ModeId = "classic" | "timeattack" | "endless" | "boss" | "daily";

export interface ModeConfig {
  id: ModeId;
  label: string;
  icon: string;
  tagline: string;
  description: string;
  /** null = no lives (Time Attack). */
  lives: number | null;
  timeLimit: number | null;
  wordsPerWave: number;
  /** A boss appears after every N completed waves (0 = never). */
  bossEvery: number;
  /** Difficulty rises smoothly with time instead of per wave. */
  continuous: boolean;
  /** Multiplier on the spawn interval (<1 = more words). */
  spawnScale: number;
  allowRevive: boolean;
  fixedDifficulty?: DifficultyId;
}

export const MAX_LIVES = 5;

export const MODES: Record<ModeId, ModeConfig> = {
  classic: {
    id: "classic",
    label: "Classic Survival",
    icon: "♥",
    tagline: "3 lives. Survive.",
    description:
      "Three lives. Words keep coming and the pace creeps up each wave. A boss shows up every 5 waves.",
    lives: 3,
    timeLimit: null,
    wordsPerWave: 10,
    bossEvery: 5,
    continuous: false,
    spawnScale: 1,
    allowRevive: true,
  },
  timeattack: {
    id: "timeattack",
    label: "Time Attack",
    icon: "⏱",
    tagline: "60 seconds. Max score.",
    description:
      "Destroy as many words as you can in 60 seconds. Missed words cost 2 seconds instead of a life.",
    lives: null,
    timeLimit: 60,
    wordsPerWave: 12,
    bossEvery: 0,
    continuous: false,
    spawnScale: 0.75,
    allowRevive: false,
  },
  endless: {
    id: "endless",
    label: "Endless",
    icon: "∞",
    tagline: "No limit. Beat your best.",
    description:
      "Five lives and no finish line. Difficulty ramps up smoothly every second. Chase your personal best.",
    lives: 5,
    timeLimit: null,
    wordsPerWave: 10,
    bossEvery: 0,
    continuous: true,
    spawnScale: 1,
    allowRevive: true,
  },
  boss: {
    id: "boss",
    label: "Boss Mode",
    icon: "☠",
    tagline: "Bosses every 2 waves.",
    description:
      "Short waves, frequent bosses. Defeat each one by typing its phrases before it reaches the danger zone.",
    lives: 3,
    timeLimit: null,
    wordsPerWave: 6,
    bossEvery: 2,
    continuous: false,
    spawnScale: 1,
    allowRevive: true,
  },
  daily: {
    id: "daily",
    label: "Daily Challenge",
    icon: "★",
    tagline: "Same for everyone, today.",
    description:
      "A fixed run generated from today's date: same words, same boss, same twist for every player. Plays on Normal.",
    lives: 3,
    timeLimit: null,
    wordsPerWave: 8,
    bossEvery: 0,
    continuous: false,
    spawnScale: 1,
    allowRevive: true,
    fixedDifficulty: "normal",
  },
};

export const MODE_ORDER: ModeId[] = [
  "classic",
  "timeattack",
  "endless",
  "boss",
  "daily",
];
