import type { DifficultyConfig } from "../config/difficulty";
import type { DailyModifier } from "../config/daily";
import type { RegularKind, SpawnSpec } from "../entities/types";
import type { Rng } from "./rng";
import type { WordGenerator } from "./WordGenerator";

const GLYPHS: Record<RegularKind, string> = {
  normal: "",
  rusher: "⚡",
  ghost: "👻",
  gold: "★",
  freeze: "❄",
  bomb: "💣",
  life: "♥",
};

export function glyphFor(kind: RegularKind, timeAttack: boolean): string {
  if (kind === "life" && timeAttack) return "+4s";
  return GLYPHS[kind];
}

/**
 * Builds the next spawn (word + special-enemy type + x position).
 * Special enemies appear with a cooldown so they stay special.
 */
export class SpecFactory {
  private sinceSpecial = 2;

  constructor(
    private gen: WordGenerator,
    private rng: Rng,
    private diff: DifficultyConfig,
    private mod: DailyModifier | null,
  ) {}

  create(level: number, avoid: ReadonlySet<string>): SpawnSpec {
    const kind = this.pickKind(level);
    let tier = this.gen.tierFor(level, this.diff, this.mod?.tierBonus ?? 0);
    if (kind === "rusher") tier = Math.min(tier, 2);
    else if (kind !== "normal" && kind !== "ghost") tier = Math.min(tier, 3);
    const word = this.gen.word(tier, avoid);
    return { word, kind, xr: this.rng() };
  }

  private pickKind(level: number): RegularKind {
    this.sinceSpecial++;
    if (this.sinceSpecial < 3) return "normal";
    const r = this.rng();
    const table: [RegularKind, number, number][] = [
      ["gold", 0.07 + (this.mod?.goldBoost ?? 0), 1],
      ["rusher", 0.08, 2],
      ["ghost", 0.07 + (this.mod?.ghostBoost ?? 0), 3],
      ["freeze", 0.04, 3],
      ["life", 0.03, 3],
      ["bomb", 0.03, 4],
    ];
    let acc = 0;
    for (const [kind, p, minLevel] of table) {
      if (level < minLevel) continue;
      acc += p;
      if (r < acc) {
        this.sinceSpecial = 0;
        return kind;
      }
    }
    return "normal";
  }
}
