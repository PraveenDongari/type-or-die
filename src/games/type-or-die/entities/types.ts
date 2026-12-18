import type { BossDef } from "../config/bosses";
import type { DifficultyId } from "../config/difficulty";
import type { ModeId } from "../config/modes";

export type Phase = "ready" | "playing" | "paused" | "gameover";

export type EnemyKind =
  | "normal"
  | "rusher"
  | "ghost"
  | "gold"
  | "freeze"
  | "bomb"
  | "life"
  | "boss";

export type RegularKind = Exclude<EnemyKind, "boss">;

export interface BossState {
  def: BossDef;
  index: number;
  hp: number;
  maxHp: number;
  phrases: string[];
  phraseIdx: number;
  startY: number;
  speed: number;
  phraseTimer: number;
  phraseLimit: number;
  minionTimer: number;
  enraged: boolean;
}

export interface Enemy {
  id: number;
  word: string;
  kind: EnemyKind;
  glyph: string;
  /** Centre x as a fraction of field width. */
  x: number;
  /** Centre y (bottom edge for bosses) as a fraction of field height. */
  y: number;
  spawnY: number;
  speedMul: number;
  age: number;
  typo: boolean;
  dead: boolean;
  /** Hit-flash timer (seconds). */
  hit: number;
  boss?: BossState;
}

export interface SpawnSpec {
  word: string;
  kind: RegularKind;
  /** Random x position in 0..1, mapped to the playable range at spawn time. */
  xr: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface Banner {
  text: string;
  sub?: string;
  life: number;
  maxLife: number;
  color: string;
}

export interface HudSnapshot {
  phase: Phase;
  score: number;
  lives: number | null;
  maxLives: number;
  combo: number;
  maxCombo: number;
  multiplier: number;
  wpm: number;
  accuracy: number;
  words: number;
  missed: number;
  errors: number;
  correctChars: number;
  bosses: number;
  elapsed: number;
  timeLeft: number | null;
  wave: number;
  boss: { name: string; hp: number; maxHp: number } | null;
  frozen: boolean;
  progress: { done: number; total: number } | null;
  reviveUsed: boolean;
}

export type EndReason = "lives" | "time" | "complete";

export interface RunResult {
  sessionId: string;
  mode: ModeId;
  difficulty: DifficultyId;
  reason: EndReason;
  score: number;
  wpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  words: number;
  missed: number;
  maxCombo: number;
  wave: number;
  bosses: number;
  survivalMs: number;
  completed: boolean;
  dailyKey?: string;
  dateISO: string;
}
