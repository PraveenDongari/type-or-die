import { clamp } from "../word-generator/rng";

/** Words spawn here (fraction of field height, just above the top edge). */
export const SPAWN_Y = -0.05;
/** The danger zone starts here. Words whose centre reaches it are missed. */
export const DANGER_Y = 0.84;

export const MONO =
  'ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", "Liberation Mono", "Courier New", monospace';

/** Approximate glyph width / font size for monospace fonts. */
export const CHAR_W = 0.62;

export function fontSizeFor(width: number): number {
  return Math.round(clamp(width / 26, 15, 24));
}

/** Greedy word-wrap using a character budget (monospace assumption). */
export function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (!line) line = w;
    else if (line.length + 1 + w.length <= maxChars) line += " " + w;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface BossCardMetrics {
  cardW: number;
  pad: number;
  titleH: number;
  lineH: number;
  maxChars: number;
}

export function bossCardMetrics(width: number, fs: number): BossCardMetrics {
  const cardW = Math.min(width - 16, 580);
  const pad = Math.round(fs * 0.85);
  return {
    cardW,
    pad,
    titleH: Math.round(fs * 2),
    lineH: Math.round(fs * 1.5),
    maxChars: Math.max(10, Math.floor((cardW - pad * 2) / (fs * CHAR_W))),
  };
}

export function bossCardHeight(width: number, fs: number, phrase: string): number {
  const m = bossCardMetrics(width, fs);
  const lines = wrapText(phrase, m.maxChars).length;
  return m.pad * 2 + m.titleH + lines * m.lineH;
}
