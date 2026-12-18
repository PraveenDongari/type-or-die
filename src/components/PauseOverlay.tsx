import { useEffect, useRef } from "react";
import { SoundIcon } from "./Header";

interface PauseOverlayProps {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMute: () => void;
}

/** Covers only the playfield (words are hidden while paused so you can't peek). */
export function PauseOverlay({ muted, onResume, onRestart, onHome, onToggleMute }: PauseOverlayProps) {
  const resumeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    resumeRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-bg/90 p-4 backdrop-blur-sm">
      <div className="animate-pop w-full max-w-xs space-y-3 rounded-2xl border border-line bg-panel p-5 text-center shadow-2xl">
        <h2 className="font-mono text-2xl font-black tracking-tight">PAUSED</h2>
        <p className="text-sm text-muted">The words are hidden while the game is paused.</p>
        <button
          ref={resumeRef}
          type="button"
          onClick={onResume}
          className="h-12 w-full rounded-xl bg-accent font-mono text-base font-black uppercase tracking-wider text-bg transition hover:brightness-110 active:scale-[0.98]"
        >
          Resume
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="h-11 rounded-xl border border-line bg-bg2 text-sm font-bold transition hover:border-accent"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={onHome}
            className="h-11 rounded-xl border border-line bg-bg2 text-sm font-bold transition hover:border-accent"
          >
            Home
          </button>
        </div>
        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          className="mx-auto flex items-center gap-2 text-sm text-muted transition hover:text-ink"
        >
          <SoundIcon muted={muted} />
          {muted ? "Sound is off" : "Sound is on"}
        </button>
        <p className="text-[11px] text-muted/80">Tip: press Esc to pause or resume on a keyboard.</p>
      </div>
    </div>
  );
}
