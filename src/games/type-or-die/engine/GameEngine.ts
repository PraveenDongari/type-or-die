import { calcAccuracy, calcWpm } from "../../../services/statisticsService";
import { BOSSES } from "../config/bosses";
import { DAILY_BOSS_HP } from "../config/daily";
import { DIFFICULTIES, type DifficultyConfig, type DifficultyId } from "../config/difficulty";
import { MAX_LIVES, MODES, type ModeConfig, type ModeId } from "../config/modes";
import type { ThemeColors } from "../config/themes";
import type {
  Banner,
  Enemy,
  EndReason,
  FloatText,
  HudSnapshot,
  Particle,
  Phase,
  RunResult,
  SpawnSpec,
} from "../entities/types";
import { ScoreSystem, KIND_MULT } from "../systems/ScoreSystem";
import { SpawnSystem, type SpawnAction } from "../systems/SpawnSystem";
import { TypingSystem } from "../systems/TypingSystem";
import { buildDailyChallenge, type DailyChallenge } from "../word-generator/dailyChallenge";
import { clamp, createRng, getDailyKey, type Rng } from "../word-generator/rng";
import { glyphFor, SpecFactory } from "../word-generator/SpecFactory";
import { WordGenerator } from "../word-generator/WordGenerator";
import type { AudioEngine } from "./AudioEngine";
import { bossCardHeight, CHAR_W, DANGER_Y, fontSizeFor, SPAWN_Y } from "./layout";
import { kindColor, Renderer, type RenderState } from "./Renderer";

const READY_TIME = 1.3;
const FREEZE_TIME = 4.5;
const MAX_PARTICLES = 240;

export interface EngineOptions {
  mode: ModeId;
  difficulty: DifficultyId;
  sessionId: string;
  audio: AudioEngine;
  colors: ThemeColors;
  reducedMotion: boolean;
  onHud: (s: HudSnapshot) => void;
  /** The engine wants the input box set to this value (e.g. a word was destroyed). */
  onInput: (value: string) => void;
  onGameOver: (r: RunResult, canRevive: boolean) => void;
}

/**
 * Custom game engine: owns all game state, runs the update loop, and hands a
 * render state to the Renderer. React only sees throttled HUD snapshots.
 */
export class GameEngine {
  readonly mode: ModeConfig;
  readonly diff: DifficultyConfig;
  readonly daily: DailyChallenge | null;
  readonly sessionId: string;

  phase: Phase = "ready";

  private resumePhase: Phase = "ready";
  private w = 800;
  private h = 600;
  private fs = 18;
  private renderer: Renderer | null = null;
  private raf = 0;
  private last = 0;
  private destroyed = false;
  private pausedFrames = 0;

  private enemies: Enemy[] = [];
  private particles: Particle[] = [];
  private floats: FloatText[] = [];
  private banners: Banner[] = [];
  private nextId = 1;

  private score: ScoreSystem;
  private typing = new TypingSystem();
  private spawner: SpawnSystem;
  private gen: WordGenerator;
  private liveRng: Rng;

  private lives: number | null;
  private timeLeft: number | null;
  private elapsed = 0;
  private readyTimer = READY_TIME;
  private words = 0;
  private missed = 0;
  private wpmChars = 0;
  private bosses = 0;
  private freezeTimer = 0;
  private shake = 0;
  private flash = 0;
  private errorFlash = 0;
  private extraLifeUsed = false;
  private canRevive = false;
  private lastHud = 0;
  private rs: RenderState;

  constructor(private opts: EngineOptions) {
    this.mode = MODES[opts.mode];
    this.diff = DIFFICULTIES[this.mode.fixedDifficulty ?? opts.difficulty];
    this.sessionId = opts.sessionId;
    this.daily =
      opts.mode === "daily"
        ? buildDailyChallenge(getDailyKey(), this.diff, this.mode.wordsPerWave)
        : null;

    this.liveRng = createRng(this.daily?.liveSeed);
    this.gen = new WordGenerator(this.liveRng);
    const factory = new SpecFactory(this.gen, this.liveRng, this.diff, this.daily?.modifier ?? null);
    this.spawner = new SpawnSystem(this.mode, this.diff, factory, this.liveRng, this.daily);
    this.score = new ScoreSystem(this.diff.scoreMult);
    this.lives = this.mode.lives;
    this.timeLeft = this.mode.timeLimit;
    if (this.daily) {
      this.addBanner(`★ ${this.daily.modifier.name}`, this.daily.modifier.desc, opts.colors.gold, 3.2);
    }

    this.rs = {
      w: this.w,
      h: this.h,
      fs: this.fs,
      colors: opts.colors,
      time: 0,
      enemies: this.enemies,
      targetId: null,
      typedLen: 0,
      particles: this.particles,
      floats: this.floats,
      banners: this.banners,
      frozen: false,
      shake: 0,
      flash: 0,
      errorFlash: 0,
      danger: 0,
      phase: this.phase,
      reduced: opts.reducedMotion,
    };
  }

  // -------------------------------------------------------------- lifecycle

  get dailyKey(): string | undefined {
    return this.daily?.key;
  }

  /** Total rejected (wrong) keystrokes so far. */
  get errors(): number {
    return this.typing.incorrectChars;
  }

  attach(canvas: HTMLCanvasElement): void {
    this.renderer = new Renderer(canvas);
    this.renderer.resize(this.w, this.h, 1);
    this.startLoop();
  }

  resize(w: number, h: number, dpr: number): void {
    this.w = Math.max(1, w);
    this.h = Math.max(1, h);
    this.fs = fontSizeFor(this.w);
    this.renderer?.resize(this.w, this.h, dpr);
  }

  private startLoop(): void {
    if (this.raf || this.destroyed) return;
    this.last = performance.now();
    const tick = (t: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (t - this.last) / 1000));
      this.last = t;
      this.update(dt);
      this.draw();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.renderer = null;
  }

  pause(): void {
    if (this.phase !== "playing" && this.phase !== "ready") return;
    this.resumePhase = this.phase;
    this.phase = "paused";
    this.pausedFrames = 0;
    this.emitHud(true);
  }

  resume(): void {
    if (this.phase !== "paused") return;
    this.phase = this.resumePhase;
    this.last = performance.now();
    this.emitHud(true);
  }

  /** Grants the single rewarded extra life. Returns false if not allowed. */
  revive(): boolean {
    if (this.phase !== "gameover" || !this.canRevive || this.extraLifeUsed) return false;
    this.extraLifeUsed = true;
    this.canRevive = false;
    this.lives = 1;
    this.enemies.length = 0;
    this.typing.reset();
    this.opts.onInput("");
    this.spawner.afterRevive();
    this.phase = "ready";
    this.readyTimer = READY_TIME;
    this.addBanner("EXTRA LIFE", "Field cleared. Good luck!", this.opts.colors.good, 1.4);
    this.opts.audio.play("life");
    this.emitHud(true);
    return true;
  }

  // ------------------------------------------------------------------ input

  /**
   * Feed the raw input-box value. Returns the value the box should show
   * (typos are rejected, completed words clear the box).
   */
  input(raw: string): string {
    if (this.phase !== "playing") return "";
    const outcomes = this.typing.setInput(raw, this.enemies);
    for (const o of outcomes) {
      if (o.kind === "accepted") this.opts.audio.play("key");
      else if (o.kind === "rejected") this.onTypo();
      else if (o.enemy) this.completeEnemy(o.enemy);
      if (this.phase !== "playing") break;
    }
    this.emitHud();
    return this.typing.input;
  }

  private onTypo(): void {
    const t = this.typing.target;
    if (t) t.typo = true;
    this.errorFlash = 0.18;
    const broke = this.score.typo(this.diff.forgiving);
    if (broke) this.floatText(this.w / 2, this.h * 0.7, "COMBO LOST", this.opts.colors.danger, 14);
    // The Berserker charges when you mistype.
    const boss = this.enemies.find((e) => e.boss?.def.challenge === "rage");
    if (boss) boss.y += 0.025;
    this.opts.audio.play("error");
  }

  // ----------------------------------------------------------------- update

  private update(dt: number): void {
    this.updateFx(dt);

    if (this.phase === "ready") {
      this.readyTimer -= dt;
      if (this.readyTimer <= 0) {
        this.phase = "playing";
        this.addBanner("GO!", undefined, this.opts.colors.accent, 0.7);
        this.opts.audio.play("go");
        this.emitHud(true);
      } else this.emitHud();
      return;
    }
    if (this.phase !== "playing") return;

    this.elapsed += dt;
    if (this.timeLeft !== null) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.end("time");
        return;
      }
    }

    const frozen = this.freezeTimer > 0;
    if (frozen) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    const fm = frozen ? 0.22 : 1;

    // ---- spawning / waves
    const level = this.spawner.level(this.elapsed);
    const actions = this.spawner.update(dt, {
      elapsed: this.elapsed,
      activeRegular: this.enemies.filter((e) => !e.boss).length,
      activeAll: this.enemies.length,
      avoid: this.activeLetters(),
    });
    for (const a of actions) this.handleAction(a);

    // ---- movement
    const speed = this.spawner.speed(level);
    for (const e of this.enemies) {
      e.age += dt;
      e.hit = Math.max(0, e.hit - dt);
      if (e.boss) this.updateBoss(e, dt, fm);
      else e.y += speed * e.speedMul * fm * dt;
    }

    // ---- danger zone
    for (const e of [...this.enemies]) {
      if (e.dead || e.y < DANGER_Y) continue;
      if (e.boss) this.bossEscaped(e);
      else this.missEnemy(e);
      if (this.phase !== "playing") return;
    }

    if (this.spawner.isDone && this.enemies.length === 0) {
      this.end("complete");
      return;
    }
    this.emitHud();
  }

  private updateFx(dt: number): void {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      p.life -= dt;
    }
    for (const f of this.floats) {
      f.y -= 46 * dt;
      f.life -= dt;
    }
    for (const b of this.banners) b.life -= dt;
    // in-place compaction keeps the arrays referenced by the render state valid
    compact(this.particles, (p) => p.life > 0);
    compact(this.floats, (f) => f.life > 0);
    compact(this.banners, (b) => b.life > 0);
    this.shake = Math.max(0, this.shake - dt * 2.6);
    this.flash = Math.max(0, this.flash - dt * 2.2);
    this.errorFlash = Math.max(0, this.errorFlash - dt);
  }

  private handleAction(a: SpawnAction): void {
    const c = this.opts.colors;
    switch (a.type) {
      case "spawn":
        this.spawn(a.spec);
        break;
      case "wave":
        this.addBanner(`WAVE ${a.wave}`, undefined, c.accent, 1.3);
        this.opts.audio.play("wave");
        break;
      case "boss-warning":
        this.addBanner("⚠ BOSS INCOMING", undefined, c.danger, 2);
        this.opts.audio.play("boss");
        break;
      case "boss":
        this.spawnBoss(a.index, a.final);
        break;
    }
  }

  // ---------------------------------------------------------------- spawning

  private activeLetters(): Set<string> {
    const s = new Set<string>();
    for (const e of this.enemies) if (!e.dead) s.add(e.word[0].toLowerCase());
    return s;
  }

  private spawn(spec: SpawnSpec): void {
    const e: Enemy = {
      id: this.nextId++,
      word: spec.word,
      kind: spec.kind,
      glyph: glyphFor(spec.kind, this.mode.id === "timeattack"),
      x: this.placeX(spec),
      y: SPAWN_Y,
      spawnY: SPAWN_Y,
      speedMul: spec.kind === "rusher" ? 1.7 : 1,
      age: 0,
      typo: false,
      dead: false,
      hit: 0,
    };
    this.enemies.push(e);
  }

  private placeX(spec: SpawnSpec): number {
    const glyphW = spec.kind === "normal" ? 0 : this.fs * 1.7;
    const half = (spec.word.length * this.fs * CHAR_W + this.fs * 1.4 + glyphW) / 2 / this.w;
    const lo = half + 0.012;
    const hi = 1 - half - 0.012;
    if (lo >= hi) return 0.5;
    // Daily Challenge: positions come from the seeded script only.
    const candidates = this.daily
      ? [spec.xr]
      : [spec.xr, Math.random(), Math.random(), Math.random()];
    let best = lo + spec.xr * (hi - lo);
    let bestGap = -1;
    for (const c of candidates) {
      const x = lo + c * (hi - lo);
      let gap = 1;
      for (const o of this.enemies) {
        if (o.boss || o.y > 0.3) continue;
        gap = Math.min(gap, Math.abs(o.x - x));
      }
      if (gap > bestGap) {
        bestGap = gap;
        best = x;
      }
    }
    return best;
  }

  private bossTier(index: number): number {
    return clamp(this.diff.sentenceTier + Math.floor(index / 2), 1, 5);
  }

  private spawnBoss(index: number, final: boolean): void {
    const useDaily = !!this.daily && final;
    const def = useDaily ? BOSSES[this.daily!.bossIndex] : BOSSES[index % BOSSES.length];
    const hp = this.daily ? DAILY_BOSS_HP : Math.min(7, 3 + Math.floor(index / 2));
    const phrases = useDaily
      ? [...this.daily!.bossPhrases]
      : this.gen.sentences(hp, this.bossTier(index));
    const total = phrases.reduce((n, p) => n + p.length, 0);
    const longest = phrases.reduce((a, b) => (b.length > a.length ? b : a), "");
    const cardH = bossCardHeight(this.w, this.fs, longest);
    const startY = clamp(cardH / this.h + 0.03, 0.22, 0.58);
    const duration = total / this.diff.bossCps + 8;

    const e: Enemy = {
      id: this.nextId++,
      word: phrases[0],
      kind: "boss",
      glyph: "",
      x: 0.5,
      y: startY,
      spawnY: startY,
      speedMul: 1,
      age: 0,
      typo: false,
      dead: false,
      hit: 0,
      boss: {
        def,
        index,
        hp,
        maxHp: hp,
        phrases,
        phraseIdx: 0,
        startY,
        speed: (DANGER_Y - startY) / duration,
        phraseTimer: 0,
        phraseLimit: this.phraseLimit(phrases[0]),
        minionTimer: 3.5,
        enraged: false,
      },
    };
    this.enemies.push(e);
    this.addBanner(def.name.toUpperCase(), def.tagline, this.opts.colors.danger, 2.4);
    this.opts.audio.play("boss");
  }

  private phraseLimit(phrase: string): number {
    return phrase.length / (this.diff.bossCps * 1.1) + 3;
  }

  private updateBoss(e: Enemy, dt: number, fm: number): void {
    const b = e.boss;
    if (!b) return;
    const rage = b.def.challenge === "rage";
    if (rage && !b.enraged && b.hp <= b.maxHp / 2) {
      b.enraged = true;
      this.addBanner("ENRAGED!", undefined, this.opts.colors.accent2, 1.2);
      this.opts.audio.play("boss");
    }
    e.y += b.speed * (b.enraged ? 1.35 : 1) * fm * dt;
    b.phraseTimer += dt;

    if (b.def.challenge === "swarm") {
      b.minionTimer -= dt;
      if (b.minionTimer <= 0) {
        const regular = this.enemies.filter((x) => !x.boss).length;
        if (regular < 3) this.spawnMinion(e);
        b.minionTimer = Math.max(2.6, this.spawner.interval(this.spawner.level(this.elapsed)) * 1.6);
      }
    }

    if (b.def.challenge === "regen" && b.phraseTimer > b.phraseLimit) {
      const heal = b.hp < b.maxHp;
      if (heal) b.hp++;
      const fresh = this.gen.sentence(this.bossTier(b.index));
      b.phrases[b.phraseIdx] = fresh;
      e.word = fresh;
      b.phraseTimer = 0;
      b.phraseLimit = this.phraseLimit(fresh);
      if (this.typing.release(e)) this.opts.onInput("");
      this.addBanner(heal ? "IT REGENERATES!" : "NEW PHRASE!", undefined, this.opts.colors.accent2, 1.1);
      this.opts.audio.play("boss");
    }
  }

  private spawnMinion(boss: Enemy): void {
    const avoid = new Set<string>([...this.activeLetters(), boss.word[0].toLowerCase()]);
    const tier = this.gen.tierFor(this.spawner.level(this.elapsed), this.diff);
    this.spawn({ word: this.gen.word(tier, avoid), kind: "normal", xr: this.liveRng() });
  }

  // --------------------------------------------------------------- outcomes

  private completeEnemy(e: Enemy): void {
    if (e.dead) return; // a word can only ever be scored once
    const c = this.opts.colors;
    this.words++;
    this.wpmChars += e.word.length;

    const fall = clamp((e.y - e.spawnY) / (DANGER_Y - e.spawnY), 0, 1);
    const res = this.score.kill({
      length: e.word.length,
      fall,
      perfect: !e.typo,
      kindMult: KIND_MULT[e.kind] ?? 1,
    });
    const px = e.x * this.w;
    const py = e.boss ? Math.max(20, e.y * this.h - 60) : e.y * this.h;
    const color = kindColor(e.kind, c);
    this.burst(px, py, color, e.boss ? 26 : 14);
    const mult = res.multiplier > 1 ? `  ×${res.multiplier}` : "";
    this.floatText(px, py - 18, `+${res.points}${mult}`, color, 16);
    this.opts.audio.play("kill", this.score.combo);

    if (res.streak) {
      this.addBanner(
        `${res.streak.at} STREAK!`,
        `+${res.streakBonus} bonus${res.streak.life ? " · +1 life" : ""}`,
        c.gold,
        1.5,
      );
      if (res.streak.life) this.gainLife();
      this.opts.audio.play("power");
    }

    if (e.boss) {
      this.hitBoss(e);
      return;
    }

    e.dead = true;
    this.removeDead();
    switch (e.kind) {
      case "freeze":
        this.freezeTimer = FREEZE_TIME;
        this.floatText(px, py - 42, "FREEZE!", c.ice, 16);
        this.opts.audio.play("power");
        break;
      case "bomb":
        this.detonate(px, py);
        break;
      case "life":
        this.lifeBonus(px, py);
        break;
      case "gold":
        this.floatText(px, py - 42, "★ BONUS", c.gold, 14);
        break;
      default:
        break;
    }
  }

  private hitBoss(e: Enemy): void {
    const b = e.boss;
    if (!b) return;
    const c = this.opts.colors;
    b.hp--;
    e.hit = 0.3;
    this.opts.audio.play("bosshit");

    if (b.hp <= 0) {
      e.dead = true;
      this.removeDead();
      this.bosses++;
      const bonus = Math.round(500 * (b.index + 1) * this.diff.scoreMult);
      this.score.add(bonus);
      this.burst(e.x * this.w, e.y * this.h * 0.6, c.gold, 60);
      this.shake = 0.6;
      this.flash = 0;
      this.gainLife();
      this.addBanner("BOSS DEFEATED!", `+${bonus} · +1 life`, c.gold, 2);
      this.opts.audio.play("bossdown");
      const wave = this.spawner.bossEnded();
      if (wave !== null) this.addBanner(`WAVE ${wave}`, undefined, c.accent, 1.3);
      return;
    }

    b.phraseIdx++;
    const next = b.phrases[b.phraseIdx] ?? (b.phrases[b.phraseIdx] = this.gen.sentence(this.bossTier(b.index)));
    e.word = next;
    b.phraseTimer = 0;
    b.phraseLimit = this.phraseLimit(next);
    e.typo = false;
    e.y = Math.max(b.startY, e.y - 0.06); // knockback
    this.shake = 0.25;
    this.floatText(e.x * this.w, Math.max(30, e.y * this.h - 100), "HIT!", c.danger, 20);
  }

  private bossEscaped(e: Enemy): void {
    e.dead = true;
    this.removeDead();
    if (this.typing.release(e)) this.opts.onInput("");
    this.score.miss();
    this.shake = 1;
    this.flash = 1;
    this.opts.audio.play("miss");
    if (this.lives !== null) this.lives = Math.max(0, this.lives - 2);
    this.addBanner("THE BOSS ESCAPED", "-2 lives", this.opts.colors.danger, 2);
    const wave = this.spawner.bossEnded();
    if (this.lives !== null && this.lives <= 0) {
      this.end("lives");
      return;
    }
    if (wave !== null) this.addBanner(`WAVE ${wave}`, undefined, this.opts.colors.accent, 1.3);
  }

  private missEnemy(e: Enemy): void {
    e.dead = true;
    this.removeDead();
    if (this.typing.release(e)) this.opts.onInput("");
    this.missed++;
    this.score.miss();
    this.shake = 0.7;
    this.flash = 0.8;
    this.opts.audio.play("miss");
    const x = clamp(e.x * this.w, 40, this.w - 40);
    this.burst(x, this.h * DANGER_Y, this.opts.colors.danger, 12);

    if (this.lives !== null) {
      this.lives--;
      this.floatText(x, this.h * DANGER_Y - 24, "−1 ♥", this.opts.colors.danger, 20);
      if (this.lives <= 0) this.end("lives");
    } else if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - 2);
      this.floatText(x, this.h * DANGER_Y - 24, "−2s", this.opts.colors.danger, 20);
    }
  }

  private detonate(px: number, py: number): void {
    const c = this.opts.colors;
    for (const o of this.enemies) {
      if (o.boss || o.dead) continue;
      o.dead = true;
      const pts = Math.round(o.word.length * 5 * this.diff.scoreMult);
      this.score.add(pts);
      this.burst(o.x * this.w, o.y * this.h, c.accent2, 10);
      this.floatText(o.x * this.w, o.y * this.h, `+${pts}`, c.accent2, 14);
    }
    this.removeDead();
    this.typing.reset();
    this.opts.onInput("");
    this.shake = 0.5;
    this.flash = 0.35;
    this.burst(px, py, c.accent2, 40);
    this.floatText(px, py - 42, "BOOM!", c.accent2, 18);
    this.opts.audio.play("bomb");
  }

  private lifeBonus(px: number, py: number): void {
    const c = this.opts.colors;
    if (this.lives === null) {
      if (this.timeLeft !== null) this.timeLeft += 4;
      this.floatText(px, py - 42, "+4 SECONDS", c.good, 16);
      this.opts.audio.play("life");
    } else if (this.lives < MAX_LIVES) {
      this.gainLife();
      this.floatText(px, py - 42, "+1 ♥", c.good, 18);
    } else {
      const pts = Math.round(500 * this.diff.scoreMult);
      this.score.add(pts);
      this.floatText(px, py - 42, `+${pts} (lives full)`, c.good, 14);
      this.opts.audio.play("power");
    }
  }

  private gainLife(): void {
    if (this.lives === null || this.lives >= MAX_LIVES) return;
    this.lives++;
    this.opts.audio.play("life");
  }

  private removeDead(): void {
    compact(this.enemies, (e) => !e.dead);
  }

  // --------------------------------------------------------------- game end

  private buildResult(reason: EndReason): RunResult {
    const ms = Math.round(this.elapsed * 1000);
    return {
      sessionId: this.sessionId,
      mode: this.mode.id,
      difficulty: this.diff.id,
      reason,
      score: this.score.score,
      wpm: calcWpm(this.wpmChars, ms),
      accuracy: calcAccuracy(this.typing.correctChars, this.typing.incorrectChars),
      correctChars: this.typing.correctChars,
      incorrectChars: this.typing.incorrectChars,
      words: this.words,
      missed: this.missed,
      maxCombo: this.score.maxCombo,
      wave: this.spawner.wave,
      bosses: this.bosses,
      survivalMs: ms,
      completed: reason === "complete",
      dailyKey: this.dailyKey,
      dateISO: new Date().toISOString(),
    };
  }

  private end(reason: EndReason): void {
    if (this.phase === "gameover") return;
    this.phase = "gameover";
    this.canRevive = reason === "lives" && this.mode.allowRevive && !this.extraLifeUsed;
    this.typing.reset();
    this.opts.onInput("");
    this.opts.audio.play(reason === "complete" ? "win" : "gameover");
    this.emitHud(true);
    this.opts.onGameOver(this.buildResult(reason), this.canRevive);
  }

  // ------------------------------------------------------------ HUD / render

  snapshot(): HudSnapshot {
    const ms = this.elapsed * 1000;
    const bossE = this.enemies.find((e) => e.boss);
    return {
      phase: this.phase,
      score: this.score.score,
      lives: this.lives,
      maxLives: MAX_LIVES,
      combo: this.score.combo,
      maxCombo: this.score.maxCombo,
      multiplier: this.score.multiplier,
      wpm: this.elapsed >= 2 ? calcWpm(this.wpmChars, ms) : 0,
      accuracy: calcAccuracy(this.typing.correctChars, this.typing.incorrectChars),
      words: this.words,
      missed: this.missed,
      errors: this.typing.incorrectChars,
      correctChars: this.typing.correctChars,
      bosses: this.bosses,
      elapsed: this.elapsed,
      timeLeft: this.timeLeft,
      wave: this.spawner.wave,
      boss: bossE?.boss
        ? { name: bossE.boss.def.name, hp: bossE.boss.hp, maxHp: bossE.boss.maxHp }
        : null,
      frozen: this.freezeTimer > 0,
      progress: this.daily
        ? { done: Math.min(this.spawner.spawned, this.daily.script.length), total: this.daily.script.length }
        : null,
      reviveUsed: this.extraLifeUsed,
    };
  }

  private emitHud(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastHud < 100) return;
    this.lastHud = now;
    this.opts.onHud(this.snapshot());
  }

  private draw(): void {
    if (!this.renderer) return;
    if (this.phase === "paused" && this.pausedFrames++ > 2) return; // covered by the pause overlay
    const rs = this.rs;
    rs.w = this.w;
    rs.h = this.h;
    rs.fs = this.fs;
    rs.time = performance.now() / 1000;
    rs.targetId = this.typing.target && !this.typing.target.dead ? this.typing.target.id : null;
    rs.typedLen = this.typing.input.length;
    rs.frozen = this.freezeTimer > 0;
    rs.shake = this.shake;
    rs.flash = this.flash;
    rs.errorFlash = this.errorFlash;
    rs.phase = this.phase;
    let maxY = 0;
    for (const e of this.enemies) if (e.y > maxY) maxY = e.y;
    rs.danger = clamp((maxY - 0.62) / (DANGER_Y - 0.62), 0, 1);
    this.renderer.render(rs);
  }

  // ----------------------------------------------------------------- fx util

  private addBanner(text: string, sub: string | undefined, color: string, life: number): void {
    this.banners.push({ text, sub, life, maxLife: life, color });
    if (this.banners.length > 4) this.banners.shift();
  }

  private floatText(x: number, y: number, text: string, color: string, size: number): void {
    this.floats.push({ x, y, text, life: 0.9, maxLife: 0.9, color, size });
    if (this.floats.length > 24) this.floats.shift();
  }

  private burst(x: number, y: number, color: string, n: number): void {
    const count = this.opts.reducedMotion ? Math.ceil(n / 4) : n;
    for (let i = 0; i < count && this.particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 240;
      const life = 0.5 + Math.random() * 0.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        life,
        maxLife: life,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }
}

/** Removes items in place so shared array references stay valid. */
function compact<T>(arr: T[], keep: (item: T) => boolean): void {
  let j = 0;
  for (let i = 0; i < arr.length; i++) if (keep(arr[i])) arr[j++] = arr[i];
  arr.length = j;
}
