export type SoundName =
  | "key"
  | "kill"
  | "error"
  | "miss"
  | "power"
  | "bomb"
  | "boss"
  | "bosshit"
  | "bossdown"
  | "wave"
  | "go"
  | "unlock"
  | "gameover"
  | "win"
  | "life";

type AudioCtor = typeof AudioContext;

/**
 * Tiny synthesized sound-effect engine (WebAudio). No audio files to download.
 * The context is created lazily on the first user gesture (browser policy).
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  /** Call from a click / key handler. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
        const AC = w.AudioContext ?? w.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.32;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      /* audio is optional */
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType = "square",
    vol = 0.2,
    delay = 0,
    slideTo?: number,
  ): void {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private arp(notes: number[], step = 0.08, type: OscillatorType = "triangle", vol = 0.2): void {
    notes.forEach((n, i) => this.tone(n, 0.16, type, vol, i * step));
  }

  play(name: SoundName, n = 0): void {
    if (this.muted || !this.ctx) return;
    switch (name) {
      case "key":
        this.tone(520 + Math.random() * 60, 0.03, "square", 0.04);
        break;
      case "kill": {
        // Pentatonic climb as the combo grows.
        const scale = [0, 2, 4, 7, 9];
        const step = Math.min(n, 24);
        const semis = scale[step % 5] + 12 * Math.floor(step / 5);
        const f = 392 * Math.pow(2, semis / 12);
        this.tone(f, 0.09, "triangle", 0.22);
        this.tone(f * 1.5, 0.12, "triangle", 0.12, 0.05);
        break;
      }
      case "error":
        this.tone(150, 0.12, "sawtooth", 0.14, 0, 95);
        break;
      case "miss":
        this.tone(230, 0.32, "sawtooth", 0.22, 0, 70);
        break;
      case "power":
        this.arp([523, 659, 784, 1047], 0.06);
        break;
      case "life":
        this.arp([392, 523, 659, 784, 1047], 0.07, "sine", 0.24);
        break;
      case "bomb":
        this.tone(110, 0.4, "sawtooth", 0.28, 0, 30);
        this.tone(70, 0.4, "square", 0.18, 0, 25);
        break;
      case "boss":
        this.tone(110, 0.55, "sawtooth", 0.22);
        this.tone(104, 0.55, "sawtooth", 0.22, 0.02);
        this.tone(78, 0.7, "square", 0.14, 0.3);
        break;
      case "bosshit":
        this.tone(260, 0.12, "square", 0.2, 0, 120);
        break;
      case "bossdown":
        this.arp([392, 494, 587, 784, 988, 1175], 0.07, "square", 0.16);
        break;
      case "wave":
        this.tone(660, 0.1, "triangle", 0.15);
        this.tone(880, 0.16, "triangle", 0.15, 0.09);
        break;
      case "go":
        this.tone(880, 0.22, "square", 0.14);
        break;
      case "unlock":
        this.arp([784, 988, 1175, 1568], 0.09, "sine", 0.22);
        break;
      case "gameover":
        this.arp([392, 330, 262, 196], 0.18, "sawtooth", 0.18);
        break;
      case "win":
        this.arp([523, 659, 784, 1047, 784, 1047, 1319], 0.1, "square", 0.15);
        break;
    }
  }
}

export const audio = new AudioEngine();
