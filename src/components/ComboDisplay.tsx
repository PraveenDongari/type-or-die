import { cn } from "../utils/cn";

interface ComboDisplayProps {
  combo: number;
  multiplier: number;
}

/** Combo counter with a mini bar showing progress to the next multiplier step. */
export function ComboDisplay({ combo, multiplier }: ComboDisplayProps) {
  const capped = multiplier >= 5;
  const stepProgress = capped ? 1 : (combo % 5) / 5;
  const hot = combo >= 10;
  return (
    <div
      className="flex min-w-[74px] flex-col gap-0.5"
      aria-label={`Combo ${combo}, multiplier ${multiplier}`}
    >
      <div className="flex items-baseline gap-1.5 font-mono leading-none">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Combo</span>
        <span className={cn("text-sm font-black tabular-nums", hot ? "text-gold" : "text-ink")}>
          {combo}
        </span>
        <span className={cn("text-xs font-black tabular-nums", multiplier > 1 ? "text-accent" : "text-muted")}>
          ×{multiplier}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-line/70">
        <div
          className={cn("h-full rounded-full transition-[width] duration-150", hot ? "bg-gold" : "bg-accent")}
          style={{ width: `${stepProgress * 100}%` }}
        />
      </div>
    </div>
  );
}
