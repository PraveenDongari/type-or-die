export type DifficultyId = "beginner" | "easy" | "normal" | "hard" | "expert";

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  blurb: string;
  /** Fall speed as a fraction of field height per second at level 1. */
  baseSpeed: number;
  /** Additional speed multiplier per level. */
  speedGrowth: number;
  maxSpeedMul: number;
  /** Seconds between spawns at level 1 / the fastest they can ever get. */
  startInterval: number;
  minInterval: number;
  intervalDecay: number;
  /** Max simultaneous regular words. */
  maxActive: number;
  /** Vocabulary tier window (1 = short words, 5 = long/complex). */
  tierStart: number;
  tierGrowth: number;
  tierMin: number;
  tierMax: number;
  /** Boss sentence tier at the first boss. */
  sentenceTier: number;
  scoreMult: number;
  /** Forgiving levels do not break the combo on a typo. */
  forgiving: boolean;
  /** Characters per second a boss demands (controls its descent speed). */
  bossCps: number;
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  beginner: {
    id: "beginner",
    label: "Beginner",
    blurb: "Short words, slow fall, forgiving typos",
    baseSpeed: 0.05,
    speedGrowth: 0.06,
    maxSpeedMul: 2.2,
    startInterval: 3.4,
    minInterval: 1.9,
    intervalDecay: 0.95,
    maxActive: 3,
    tierStart: 1,
    tierGrowth: 0.12,
    tierMin: 1,
    tierMax: 2,
    sentenceTier: 1,
    scoreMult: 0.6,
    forgiving: true,
    bossCps: 1.2,
  },
  easy: {
    id: "easy",
    label: "Easy",
    blurb: "Everyday words at a relaxed pace",
    baseSpeed: 0.065,
    speedGrowth: 0.07,
    maxSpeedMul: 2.4,
    startInterval: 2.8,
    minInterval: 1.5,
    intervalDecay: 0.945,
    maxActive: 4,
    tierStart: 1,
    tierGrowth: 0.15,
    tierMin: 1,
    tierMax: 3,
    sentenceTier: 2,
    scoreMult: 0.8,
    forgiving: true,
    bossCps: 1.8,
  },
  normal: {
    id: "normal",
    label: "Normal",
    blurb: "Balanced speed, mid-length words",
    baseSpeed: 0.085,
    speedGrowth: 0.08,
    maxSpeedMul: 2.6,
    startInterval: 2.3,
    minInterval: 1.1,
    intervalDecay: 0.94,
    maxActive: 5,
    tierStart: 2,
    tierGrowth: 0.15,
    tierMin: 1,
    tierMax: 4,
    sentenceTier: 3,
    scoreMult: 1,
    forgiving: false,
    bossCps: 2.5,
  },
  hard: {
    id: "hard",
    label: "Hard",
    blurb: "Long words, fast fall, typos break combos",
    baseSpeed: 0.105,
    speedGrowth: 0.09,
    maxSpeedMul: 2.8,
    startInterval: 1.9,
    minInterval: 0.85,
    intervalDecay: 0.935,
    maxActive: 6,
    tierStart: 3,
    tierGrowth: 0.18,
    tierMin: 2,
    tierMax: 5,
    sentenceTier: 4,
    scoreMult: 1.5,
    forgiving: false,
    bossCps: 3.3,
  },
  expert: {
    id: "expert",
    label: "Expert",
    blurb: "Complex vocabulary at blistering speed",
    baseSpeed: 0.13,
    speedGrowth: 0.1,
    maxSpeedMul: 3,
    startInterval: 1.6,
    minInterval: 0.65,
    intervalDecay: 0.93,
    maxActive: 7,
    tierStart: 4,
    tierGrowth: 0.2,
    tierMin: 3,
    tierMax: 5,
    sentenceTier: 5,
    scoreMult: 2,
    forgiving: false,
    bossCps: 4.2,
  },
};

export const DIFFICULTY_ORDER: DifficultyId[] = [
  "beginner",
  "easy",
  "normal",
  "hard",
  "expert",
];
