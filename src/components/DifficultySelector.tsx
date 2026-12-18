import { DIFFICULTIES, DIFFICULTY_ORDER, type DifficultyId } from "../games/type-or-die/config/difficulty";
import { cn } from "../utils/cn";

interface DifficultySelectorProps {
  value: DifficultyId;
  onChange: (d: DifficultyId) => void;
  /** Daily Challenge forces a difficulty so every player gets the same run. */
  locked?: DifficultyId;
}

export function DifficultySelector({ value, onChange, locked }: DifficultySelectorProps) {
  const current = locked ?? value;
  return (
    <div>
      <div role="radiogroup" aria-label="Difficulty" className="grid grid-cols-5 gap-1.5">
        {DIFFICULTY_ORDER.map((id, i) => {
          const d = DIFFICULTIES[id];
          const on = id === current;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={!!locked && !on}
              onClick={() => onChange(id)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border-2 px-1 py-2 text-center transition",
                on ? "border-accent bg-accent/10 text-ink" : "border-line bg-panel text-muted hover:border-muted",
                !!locked && !on && "opacity-35",
              )}
            >
              <span className="flex gap-0.5" aria-hidden>
                {DIFFICULTY_ORDER.map((_, j) => (
                  <span
                    key={j}
                    className={cn("h-1.5 w-1.5 rounded-full", j <= i ? (on ? "bg-accent" : "bg-muted") : "bg-line")}
                  />
                ))}
              </span>
              <span className="text-[11px] font-bold leading-none sm:text-sm">{d.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-muted">
        {locked ? "Daily Challenge always plays on Normal so everyone gets the same run. " : ""}
        {DIFFICULTIES[current].blurb}.
      </p>
    </div>
  );
}
