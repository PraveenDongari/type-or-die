export interface Streak {
  at: number;
  bonus: number;
  life: boolean;
}

/** Skill-based streak rewards. Never tied to time spent playing. */
export const STREAKS: Streak[] = [
  { at: 10, bonus: 250, life: false },
  { at: 25, bonus: 750, life: true },
  { at: 50, bonus: 2000, life: false },
  { at: 75, bonus: 3000, life: true },
  { at: 100, bonus: 5000, life: false },
];

export interface KillInput {
  length: number;
  /** 0 = destroyed right at the top, 1 = right at the danger zone. */
  fall: number;
  /** No typos while typing this word. */
  perfect: boolean;
  kindMult: number;
}

export interface KillResult {
  points: number;
  multiplier: number;
  streak: Streak | null;
  streakBonus: number;
}

export const KIND_MULT: Record<string, number> = {
  normal: 1,
  rusher: 2,
  ghost: 2,
  gold: 3,
  freeze: 1,
  bomb: 1,
  life: 1,
  boss: 1,
};

export class ScoreSystem {
  score = 0;
  combo = 0;
  maxCombo = 0;

  constructor(private diffMult: number) {}

  /** x1 for 0-4, x1.5 for 5-9 ... capped at x5. */
  get multiplier(): number {
    return Math.min(5, 1 + Math.floor(this.combo / 5) * 0.5);
  }

  kill(input: KillInput): KillResult {
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    const base = input.length * 10;
    const quick = Math.round(base * 0.5 * (1 - input.fall)); // fast reaction bonus
    const perfect = input.perfect ? Math.round(base * 0.25) : 0; // clean typing bonus
    const multiplier = this.multiplier;
    const points = Math.round((base + quick + perfect) * input.kindMult * multiplier * this.diffMult);
    this.score += points;

    const streak = STREAKS.find((s) => s.at === this.combo) ?? null;
    let streakBonus = 0;
    if (streak) {
      streakBonus = Math.round(streak.bonus * this.diffMult);
      this.score += streakBonus;
    }
    return { points, multiplier, streak, streakBonus };
  }

  add(points: number): void {
    this.score += points;
  }

  miss(): void {
    this.combo = 0;
  }

  /** Returns true if the combo was broken by the typo. */
  typo(forgiving: boolean): boolean {
    if (forgiving || this.combo === 0) return false;
    this.combo = 0;
    return true;
  }
}
