import { SENTENCES } from "../../../data/sentences";
import { WORDS, type Tier } from "../../../data/words";
import type { DifficultyConfig } from "../config/difficulty";
import { clamp, pick, type Rng } from "./rng";

const asTier = (t: number): Tier => clamp(Math.round(t), 1, 5) as Tier;

/**
 * Picks words and sentences from the vocabulary tiers.
 * - never repeats a word that was used recently
 * - can avoid starting letters that are already on screen, so that the first
 *   keystroke always identifies a single target
 */
export class WordGenerator {
  private recent: string[] = [];
  private recentSentences: string[] = [];

  constructor(private rng: Rng) {}

  /** Chooses a vocabulary tier for the given level (can be fractional). */
  tierFor(level: number, diff: DifficultyConfig, bonus = 0): number {
    const center = diff.tierStart + (level - 1) * diff.tierGrowth + bonus;
    const t = Math.floor(center + this.rng() * 1.2 - 0.2);
    return clamp(t, diff.tierMin, Math.max(diff.tierMax, bonus > 0 ? 5 : 0));
  }

  word(tier: number, avoid?: ReadonlySet<string>): string {
    const list = WORDS[asTier(tier)];
    let fallback = "";
    for (let i = 0; i < 30; i++) {
      const w = pick(this.rng, list);
      if (this.recent.includes(w)) continue;
      if (avoid && avoid.has(w[0])) {
        fallback = fallback || w;
        continue;
      }
      return this.remember(w);
    }
    return this.remember(fallback || pick(this.rng, list));
  }

  sentence(tier: number, avoid?: ReadonlySet<string>): string {
    const list = SENTENCES[asTier(tier)];
    let fallback = "";
    for (let i = 0; i < 30; i++) {
      const s = pick(this.rng, list);
      if (this.recentSentences.includes(s)) continue;
      if (avoid && avoid.has(s[0].toLowerCase())) {
        fallback = fallback || s;
        continue;
      }
      this.recentSentences.push(s);
      if (this.recentSentences.length > 6) this.recentSentences.shift();
      return s;
    }
    return fallback || pick(this.rng, list);
  }

  /** `count` distinct sentences for one boss fight. */
  sentences(count: number, tier: number, avoid?: ReadonlySet<string>): string[] {
    const out: string[] = [];
    for (let i = 0; i < count; i++) {
      let s = this.sentence(tier, avoid);
      let guard = 0;
      while (out.includes(s) && guard++ < 10) s = this.sentence(tier, avoid);
      out.push(s);
    }
    return out;
  }

  private remember(w: string): string {
    this.recent.push(w);
    if (this.recent.length > 18) this.recent.shift();
    return w;
  }
}
