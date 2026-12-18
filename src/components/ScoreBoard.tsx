import type { HudSnapshot } from "../games/type-or-die/entities/types";
import { formatNumber, formatTime } from "../services/statisticsService";
import { ComboDisplay } from "./ComboDisplay";
import { LivesDisplay } from "./LivesDisplay";

interface ScoreBoardProps {
  hud: HudSnapshot;
  onPause: () => void;
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1 font-mono leading-none">
      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</span>
      <span className="text-sm font-black tabular-nums text-ink">{value}</span>
    </div>
  );
}

/** Compact two-row HUD: score / lives / pause on top, live stats underneath. */
export function ScoreBoard({ hud, onPause }: ScoreBoardProps) {
  return (
    <section className="border-b border-line bg-bg2 px-3 py-1.5" aria-label="Game statistics">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Score</span>
          <span className="truncate font-mono text-2xl font-black tabular-nums leading-none text-ink">
            {formatNumber(hud.score)}
          </span>
        </div>
        <LivesDisplay lives={hud.lives} maxLives={hud.maxLives} timeLeft={hud.timeLeft} />
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause game"
          title="Pause (Esc)"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-panel text-ink transition hover:border-accent"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        </button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <ComboDisplay combo={hud.combo} multiplier={hud.multiplier} />
        <Chip label="WPM" value={String(Math.round(hud.wpm))} />
        <Chip label="Acc" value={`${Math.round(hud.accuracy)}%`} />
        {hud.progress ? (
          <Chip label="Progress" value={`${hud.progress.done}/${hud.progress.total}`} />
        ) : (
          <Chip label="Wave" value={String(hud.wave)} />
        )}
        {hud.lives !== null && <Chip label="Time" value={formatTime(hud.elapsed)} />}
        {hud.frozen && (
          <span className="rounded bg-ice/20 px-1.5 py-0.5 font-mono text-[10px] font-black uppercase tracking-wider text-ice">
            ❄ Frozen
          </span>
        )}
      </div>
    </section>
  );
}
