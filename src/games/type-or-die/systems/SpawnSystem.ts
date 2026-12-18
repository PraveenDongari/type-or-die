import type { DifficultyConfig } from "../config/difficulty";
import type { ModeConfig } from "../config/modes";
import type { SpawnSpec } from "../entities/types";
import type { DailyChallenge } from "../word-generator/dailyChallenge";
import type { Rng } from "../word-generator/rng";
import type { SpecFactory } from "../word-generator/SpecFactory";

export type SpawnAction =
  | { type: "spawn"; spec: SpawnSpec }
  | { type: "wave"; wave: number }
  | { type: "boss-warning"; index: number; final: boolean }
  | { type: "boss"; index: number; final: boolean };

export interface SpawnContext {
  elapsed: number;
  activeRegular: number;
  activeAll: number;
  avoid: ReadonlySet<string>;
}

type Stage = "normal" | "bossWait" | "bossIntro" | "boss" | "done";

/**
 * Owns the wave structure: spawn timing, difficulty level, boss scheduling.
 * Difficulty is a function of the spawn count (or time in Endless), never of
 * player performance, which keeps Daily Challenges identical for everyone.
 */
export class SpawnSystem {
  wave = 1;
  spawned = 0;
  inWave = 0;
  bossIndex = 0;
  stage: Stage = "normal";

  private timer = 1;
  private stageTimer = 0;
  private finalBoss = false;

  constructor(
    private mode: ModeConfig,
    private diff: DifficultyConfig,
    private factory: SpecFactory,
    private rng: Rng,
    private daily: DailyChallenge | null,
  ) {}

  get isDone(): boolean {
    return this.stage === "done";
  }

  /** Fractional difficulty level (1 = start). */
  level(elapsed: number): number {
    if (this.mode.continuous) return 1 + elapsed / 20;
    return this.wave + this.inWave / this.mode.wordsPerWave;
  }

  /** Fall speed (fraction of field height per second). */
  speed(level: number): number {
    const mul = Math.min(this.diff.maxSpeedMul, 1 + this.diff.speedGrowth * (level - 1));
    return this.diff.baseSpeed * mul * (this.daily?.modifier.speedMul ?? 1);
  }

  interval(level: number): number {
    const base = Math.max(
      this.diff.minInterval,
      this.diff.startInterval * Math.pow(this.diff.intervalDecay, level - 1),
    );
    return base * this.mode.spawnScale * (this.daily?.modifier.spawnMul ?? 1);
  }

  /** Called when a boss is defeated or escapes. Returns the new wave, or null if the run is finished. */
  bossEnded(): number | null {
    if (this.finalBoss) {
      this.stage = "done";
      return null;
    }
    this.bossIndex++;
    this.wave++;
    this.inWave = 0;
    this.stage = "normal";
    this.timer = 1.4;
    return this.wave;
  }

  /** After an extra life the field is cleared; give the player a breather. */
  afterRevive(): void {
    if (this.stage === "boss") this.bossEnded();
    this.timer = Math.max(this.timer, 1.4);
  }

  update(dt: number, ctx: SpawnContext): SpawnAction[] {
    const out: SpawnAction[] = [];
    switch (this.stage) {
      case "normal":
        this.updateNormal(dt, ctx, out);
        break;
      case "bossWait":
        this.stageTimer += dt;
        if (ctx.activeAll === 0 || this.stageTimer > 9) {
          this.stage = "bossIntro";
          this.stageTimer = 0;
          out.push({ type: "boss-warning", index: this.bossIndex, final: this.finalBoss });
        }
        break;
      case "bossIntro":
        this.stageTimer += dt;
        if (this.stageTimer >= 2) {
          this.stage = "boss";
          out.push({ type: "boss", index: this.bossIndex, final: this.finalBoss });
        }
        break;
      default:
        break;
    }
    return out;
  }

  private beginBossWait(final: boolean): void {
    this.finalBoss = final;
    this.stage = "bossWait";
    this.stageTimer = 0;
  }

  private updateNormal(dt: number, ctx: SpawnContext, out: SpawnAction[]): void {
    this.timer -= dt;
    // Never leave the screen empty for long.
    if (ctx.activeRegular === 0 && this.timer > 0.45) this.timer = 0.45;
    if (this.timer > 0 || ctx.activeRegular >= this.diff.maxActive) return;

    const level = this.level(ctx.elapsed);
    const spec = this.daily ? this.daily.script[this.spawned] : this.factory.create(level, ctx.avoid);
    if (!spec) {
      this.beginBossWait(true);
      return;
    }

    out.push({ type: "spawn", spec });
    this.spawned++;
    this.inWave++;
    this.timer = this.interval(level) * (0.85 + this.rng() * 0.3);

    if (this.mode.continuous) {
      const w = Math.floor(this.level(ctx.elapsed));
      if (w > this.wave) {
        this.wave = w;
        out.push({ type: "wave", wave: w });
      }
      return;
    }

    if (this.inWave >= this.mode.wordsPerWave) {
      const finished = this.wave;
      this.inWave = 0;
      if (this.daily && this.spawned >= this.daily.script.length) {
        this.beginBossWait(true);
      } else if (this.mode.bossEvery > 0 && finished % this.mode.bossEvery === 0) {
        this.beginBossWait(false);
      } else {
        this.wave++;
        out.push({ type: "wave", wave: this.wave });
      }
    }
  }
}
