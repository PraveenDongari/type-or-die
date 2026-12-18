import { cn } from "../utils/cn";
import { formatTime } from "../services/statisticsService";

interface LivesDisplayProps {
  lives: number | null;
  maxLives: number;
  /** Time Attack shows a countdown instead of lives. */
  timeLeft: number | null;
}

export function LivesDisplay({ lives, maxLives, timeLeft }: LivesDisplayProps) {
  if (lives === null) {
    const t = timeLeft ?? 0;
    const urgent = t <= 10;
    return (
      <div className="flex flex-col items-end" aria-label={`Time left ${formatTime(t)}`}>
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Time</span>
        <span
          className={cn(
            "font-mono text-xl font-black tabular-nums leading-none",
            urgent ? "text-danger" : "text-ink",
          )}
        >
          {formatTime(Math.ceil(t))}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end" aria-label={`${lives} lives left`}>
      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Lives</span>
      <div className="flex gap-0.5 leading-none">
        {Array.from({ length: maxLives }, (_, i) => (
          <span
            key={i}
            className={cn(
              "text-lg transition-all",
              i < lives ? "scale-100 text-danger" : "scale-90 text-line",
              lives === 1 && i === 0 && "animate-pulse",
            )}
          >
            ♥
          </span>
        ))}
      </div>
    </div>
  );
}
