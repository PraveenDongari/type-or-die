import type { Enemy } from "../entities/types";

export interface TypeOutcome {
  kind: "accepted" | "rejected" | "complete";
  enemy?: Enemy;
}

const norm = (s: string) => s.toLowerCase();

/**
 * Turns raw input-box changes into typing outcomes.
 *
 * - The first character locks onto the lowest matching word.
 * - Characters that do not continue any word are rejected and counted as errors.
 * - A word completes the instant its last character is typed, exactly once.
 * - Leading whitespace is ignored (so habitual spacebar presses are harmless).
 */
export class TypingSystem {
  input = "";
  target: Enemy | null = null;
  correctChars = 0;
  incorrectChars = 0;

  reset(): void {
    this.input = "";
    this.target = null;
  }

  /** Drops the current lock if it points at `e`. Returns true if input was cleared. */
  release(e: Enemy): boolean {
    if (this.target === e) {
      this.reset();
      return true;
    }
    return false;
  }

  setInput(raw: string, enemies: Enemy[]): TypeOutcome[] {
    const out: TypeOutcome[] = [];
    const next = raw;
    const cur = this.input;

    // Deletion (backspace / cut): keep the lock, free typing.
    if (next.length < cur.length && norm(cur).startsWith(norm(next))) {
      this.input = next;
      if (next === "") this.target = null;
      return out;
    }

    let appended: string;
    if (next.length >= cur.length && norm(next).startsWith(norm(cur))) {
      appended = next.slice(cur.length);
    } else {
      // Replacement or paste: start from scratch and replay.
      this.reset();
      appended = next;
    }

    for (const ch of appended) {
      const res = this.typeChar(ch, enemies);
      if (res) out.push(res);
      if (res?.kind === "complete") {
        // Anything typed after a completed word starts a fresh word.
        continue;
      }
    }
    return out;
  }

  private typeChar(ch: string, enemies: Enemy[]): TypeOutcome | null {
    if (this.input === "" && /\s/.test(ch)) return null;
    const candidate = this.input + ch;
    const t = this.pick(candidate, enemies);
    if (!t) {
      this.incorrectChars++;
      return { kind: "rejected" };
    }
    this.correctChars++;
    if (norm(candidate) === norm(t.word)) {
      this.reset();
      return { kind: "complete", enemy: t };
    }
    this.input = candidate;
    this.target = t;
    return { kind: "accepted", enemy: t };
  }

  private pick(candidate: string, enemies: Enemy[]): Enemy | null {
    const lower = norm(candidate);
    // An exact match always wins (handles words that prefix other words).
    let exact: Enemy | null = null;
    for (const e of enemies) {
      if (!e.dead && norm(e.word) === lower && (!exact || e.y > exact.y)) exact = e;
    }
    if (exact) return exact;

    const t = this.target;
    if (t && !t.dead && norm(t.word).startsWith(lower)) return t;

    let best: Enemy | null = null;
    for (const e of enemies) {
      if (e.dead || !norm(e.word).startsWith(lower)) continue;
      if (!best || e.y > best.y) best = e;
    }
    return best;
  }
}
