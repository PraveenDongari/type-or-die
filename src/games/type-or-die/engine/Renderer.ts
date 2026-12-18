import type { ThemeColors } from "../config/themes";
import type { Banner, Enemy, EnemyKind, FloatText, Particle, Phase } from "../entities/types";
import { bossCardMetrics, DANGER_Y, MONO, wrapText } from "./layout";

export interface RenderState {
  w: number;
  h: number;
  fs: number;
  colors: ThemeColors;
  time: number;
  enemies: Enemy[];
  targetId: number | null;
  typedLen: number;
  particles: Particle[];
  floats: FloatText[];
  banners: Banner[];
  frozen: boolean;
  shake: number;
  flash: number;
  errorFlash: number;
  danger: number;
  phase: Phase;
  reduced: boolean;
}

export function kindColor(kind: EnemyKind, c: ThemeColors): string {
  switch (kind) {
    case "rusher":
      return c.danger;
    case "ghost":
      return c.muted;
    case "gold":
      return c.gold;
    case "freeze":
      return c.ice;
    case "bomb":
      return c.accent2;
    case "life":
      return c.good;
    case "boss":
      return c.danger;
    default:
      return c.accent;
  }
}

export function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Draws everything on the game canvas. Pure drawing - no game logic. */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private cwCache = { fs: 0, cw: 0 };

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("Canvas 2D is not supported");
    this.ctx = ctx;
  }

  resize(w: number, h: number, dpr: number): void {
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
  }

  private charWidth(fs: number): number {
    if (this.cwCache.fs !== fs) {
      this.ctx.font = `700 ${fs}px ${MONO}`;
      this.cwCache = { fs, cw: this.ctx.measureText("M").width };
    }
    return this.cwCache.cw;
  }

  render(s: RenderState): void {
    const { ctx } = this;
    const { w, h, colors: c } = s;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (s.shake > 0 && !s.reduced) {
      ctx.translate((Math.random() - 0.5) * s.shake * 12, (Math.random() - 0.5) * s.shake * 12);
    }
    this.drawGrid(s);
    this.drawDanger(s);

    const cw = this.charWidth(s.fs);
    for (const e of s.enemies) if (e.boss) this.drawBoss(s, e, cw);
    for (const e of s.enemies) if (!e.boss) this.drawEnemy(s, e, cw);
    this.drawParticles(s);
    this.drawFloats(s);
    ctx.restore();

    this.drawBanners(s);
    this.drawOverlays(s);
  }

  // ---------------------------------------------------------------- backdrop

  private drawGrid(s: RenderState): void {
    const { ctx } = this;
    const { w, h, colors: c } = s;
    ctx.strokeStyle = withAlpha(c.line, 0.35);
    ctx.lineWidth = 1;
    const step = 44;
    ctx.beginPath();
    for (let x = step / 2; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    const off = s.reduced ? 0 : (s.time * 14) % step;
    for (let y = off; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();
  }

  private drawDanger(s: RenderState): void {
    const { ctx } = this;
    const { w, h, colors: c } = s;
    const y = DANGER_Y * h;
    const pulse = s.reduced ? 0.5 : 0.5 + 0.5 * Math.sin(s.time * 6);
    const strength = 0.14 + s.danger * (0.18 + 0.12 * pulse);

    const g = ctx.createLinearGradient(0, y, 0, h);
    g.addColorStop(0, withAlpha(c.danger, strength + 0.1));
    g.addColorStop(1, withAlpha(c.danger, strength * 0.4));
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, h - y);

    // hazard stripes
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, w, h - y);
    ctx.clip();
    ctx.strokeStyle = withAlpha(c.danger, 0.16);
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let x = -h; x < w + h; x += 26) {
      ctx.moveTo(x, h);
      ctx.lineTo(x + (h - y), y);
    }
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = withAlpha(c.danger, 0.55 + s.danger * 0.45);
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = `700 ${Math.max(10, Math.round(s.fs * 0.55))}px ${MONO}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = withAlpha(c.danger, 0.75);
    ctx.fillText("DANGER ZONE", w / 2, y + (h - y) / 2);
  }

  // ----------------------------------------------------------------- enemies

  private drawEnemy(s: RenderState, e: Enemy, cw: number): void {
    const { ctx } = this;
    const { w, h, fs, colors: c } = s;
    const isTarget = e.id === s.targetId;
    const typed = isTarget ? s.typedLen : 0;
    const col = kindColor(e.kind, c);
    const special = e.kind !== "normal";

    let alpha = 1;
    if (e.kind === "ghost" && !isTarget) {
      const t = e.age % 3.4;
      alpha = t < 2 ? 1 : t < 2.3 ? 1 - ((t - 2) / 0.3) * 0.88 : t < 3.1 ? 0.12 : 0.12 + ((t - 3.1) / 0.3) * 0.88;
    }

    ctx.font = `700 ${fs}px ${MONO}`;
    const textW = e.word.length * cw;
    const padX = fs * 0.7;
    let gw = 0;
    if (e.glyph) {
      ctx.font = `700 ${Math.round(fs * 0.9)}px ${MONO}`;
      gw = ctx.measureText(e.glyph).width + fs * 0.45;
      ctx.font = `700 ${fs}px ${MONO}`;
    }
    const pw = textW + padX * 2 + gw;
    const ph = fs * 1.9;
    const px = Math.max(4, Math.min(w - pw - 4, e.x * w - pw / 2));
    const py = e.y * h - ph / 2;
    const urgent = e.y > DANGER_Y - 0.14;

    ctx.globalAlpha = alpha;
    ctx.save();
    if (isTarget) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, ph / 2.4);
    ctx.fillStyle = withAlpha(c.panel, 0.96);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = isTarget ? 2.5 : 1.5;
    ctx.strokeStyle = urgent && !isTarget ? c.danger : special || isTarget ? col : c.line;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, ph / 2.4);
    ctx.stroke();

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    let tx = px + padX;
    const cy = py + ph / 2 + 1;
    if (e.glyph) {
      ctx.font = `700 ${Math.round(fs * 0.9)}px ${MONO}`;
      ctx.fillStyle = col;
      ctx.fillText(e.glyph, tx, cy);
      tx += gw;
      ctx.font = `700 ${fs}px ${MONO}`;
    }
    if (typed > 0) {
      ctx.fillStyle = col;
      ctx.fillText(e.word.slice(0, typed), tx, cy);
      // underline typed portion
      ctx.fillRect(tx, py + ph - fs * 0.38, typed * cw, 2);
    }
    ctx.fillStyle = c.ink;
    ctx.fillText(e.word.slice(typed), tx + typed * cw, cy);
    ctx.globalAlpha = 1;
  }

  private drawBoss(s: RenderState, e: Enemy, cw: number): void {
    const b = e.boss;
    if (!b) return;
    const { ctx } = this;
    const { w, h, fs, colors: c } = s;
    const m = bossCardMetrics(w, fs);
    const lines = wrapText(e.word, m.maxChars);
    const cardH = m.pad * 2 + m.titleH + lines.length * m.lineH;
    const x = (w - m.cardW) / 2;
    const top = Math.max(4, e.y * h - cardH);
    const isTarget = e.id === s.targetId;
    const typed = isTarget ? s.typedLen : 0;

    ctx.save();
    ctx.shadowColor = c.danger;
    ctx.shadowBlur = isTarget ? 22 : 10;
    ctx.beginPath();
    ctx.roundRect(x, top, m.cardW, cardH, 14);
    ctx.fillStyle = withAlpha(c.panel, 0.97);
    ctx.fill();
    ctx.restore();
    if (e.hit > 0) {
      ctx.beginPath();
      ctx.roundRect(x, top, m.cardW, cardH, 14);
      ctx.fillStyle = withAlpha("#ffffff", clamp01(e.hit / 0.3) * 0.45);
      ctx.fill();
    }
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = b.enraged ? c.accent2 : c.danger;
    ctx.beginPath();
    ctx.roundRect(x, top, m.cardW, cardH, 14);
    ctx.stroke();

    // title row
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    const ty = top + m.pad + m.titleH / 2;
    ctx.font = `700 ${Math.round(fs * 1.25)}px ${MONO}`;
    ctx.fillStyle = c.ink;
    ctx.fillText(b.def.glyph, x + m.pad, ty);
    ctx.font = `800 ${Math.round(fs * 0.9)}px ${MONO}`;
    ctx.fillStyle = b.enraged ? c.accent2 : c.danger;
    const title = b.enraged ? `${b.def.name.toUpperCase()} · ENRAGED` : b.def.name.toUpperCase();
    ctx.fillText(title, x + m.pad + fs * 1.9, ty);

    // HP pips
    const pip = Math.max(8, Math.min(16, (m.cardW * 0.28) / b.maxHp));
    let px = x + m.cardW - m.pad - b.maxHp * (pip + 3) + 3;
    for (let i = 0; i < b.maxHp; i++) {
      ctx.fillStyle = i < b.hp ? c.danger : withAlpha(c.line, 0.8);
      ctx.beginPath();
      ctx.roundRect(px, ty - pip * 0.45, pip, pip * 0.9, 3);
      ctx.fill();
      px += pip + 3;
    }

    // phrase
    ctx.font = `700 ${fs}px ${MONO}`;
    const fog = b.def.challenge === "fog";
    const visibleUntil = typed + 8;
    let offset = 0;
    lines.forEach((line, i) => {
      const ly = top + m.pad + m.titleH + i * m.lineH + m.lineH / 2;
      const lx = x + m.pad;
      const k = Math.max(0, Math.min(line.length, typed - offset));
      let rest = line.slice(k);
      if (fog) {
        rest = rest
          .split("")
          .map((ch, j) => (ch !== " " && offset + k + j >= visibleUntil ? "·" : ch))
          .join("");
      }
      ctx.fillStyle = c.accent;
      ctx.fillText(line.slice(0, k), lx, ly);
      ctx.fillStyle = c.ink;
      ctx.fillText(rest, lx + k * cw, ly);
      offset += line.length + 1;
    });

    // descent meter
    const frac = clamp01((e.y - b.startY) / (DANGER_Y - b.startY));
    const barY = top + cardH - 5;
    ctx.fillStyle = withAlpha(c.line, 0.6);
    ctx.fillRect(x + m.pad, barY, m.cardW - m.pad * 2, 3);
    ctx.fillStyle = frac > 0.75 ? c.danger : c.gold;
    ctx.fillRect(x + m.pad, barY, (m.cardW - m.pad * 2) * frac, 3);
  }

  // ----------------------------------------------------------------- effects

  private drawParticles(s: RenderState): void {
    const { ctx } = this;
    for (const p of s.particles) {
      ctx.globalAlpha = clamp01(p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawFloats(s: RenderState): void {
    const { ctx } = this;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const f of s.floats) {
      const t = 1 - f.life / f.maxLife;
      ctx.globalAlpha = clamp01(Math.min(1, f.life / 0.35));
      ctx.font = `800 ${f.size * (1 + Math.max(0, 0.25 - t) * 1.2)}px ${MONO}`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawBanners(s: RenderState): void {
    const { ctx } = this;
    const { w, h, fs } = s;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const list = s.banners.slice(-2);
    list.forEach((b, i) => {
      const t = (b.maxLife - b.life) / b.maxLife;
      const a = clamp01(Math.min(t / 0.1, b.life / 0.35));
      const pop = 1 + Math.max(0, 0.15 - t) * 2;
      const y = h * 0.6 + i * fs * 2.8;
      ctx.globalAlpha = a;
      ctx.font = `900 ${Math.round(fs * 1.9 * pop)}px ${MONO}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = withAlpha(s.colors.bg, 0.9);
      ctx.strokeText(b.text, w / 2, y);
      ctx.fillStyle = b.color;
      ctx.fillText(b.text, w / 2, y);
      if (b.sub) {
        ctx.font = `700 ${Math.round(fs * 0.85)}px ${MONO}`;
        ctx.lineWidth = 4;
        ctx.strokeText(b.sub, w / 2, y + fs * 1.5);
        ctx.fillStyle = s.colors.ink;
        ctx.fillText(b.sub, w / 2, y + fs * 1.5);
      }
    });
    ctx.globalAlpha = 1;
  }

  private drawOverlays(s: RenderState): void {
    const { ctx } = this;
    const { w, h, colors: c } = s;
    if (s.frozen) {
      ctx.fillStyle = withAlpha(c.ice, 0.1);
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = withAlpha(c.ice, 0.7);
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    }
    if (s.flash > 0) {
      ctx.fillStyle = withAlpha(c.danger, clamp01(s.flash) * 0.3);
      ctx.fillRect(0, 0, w, h);
    }
    if (s.errorFlash > 0) {
      ctx.strokeStyle = withAlpha(c.danger, clamp01(s.errorFlash / 0.18) * 0.7);
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    }
    if (s.phase === "ready") {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `900 ${Math.round(s.fs * 2)}px ${MONO}`;
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(s.time * 10);
      ctx.fillText("GET READY", w / 2, h * 0.5);
      ctx.globalAlpha = 1;
    }
  }
}
