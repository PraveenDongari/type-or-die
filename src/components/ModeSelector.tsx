import { MODE_ORDER, MODES, type ModeId } from "../games/type-or-die/config/modes";
import { cn } from "../utils/cn";

interface ModeSelectorProps {
  value: ModeId;
  onChange: (m: ModeId) => void;
}

export function ModeSelector({ value, onChange }: ModeSelectorProps) {
  return (
    <div>
      <div role="radiogroup" aria-label="Game mode" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {MODE_ORDER.map((id) => {
          const m = MODES[id];
          const on = id === value;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(id)}
              className={cn(
                "flex flex-col items-start gap-0.5 rounded-xl border-2 px-3 py-2.5 text-left transition",
                id === "daily" && "col-span-2 sm:col-span-1",
                on
                  ? "border-accent bg-accent/10 shadow-[0_0_0_3px_color-mix(in_oklab,var(--c-accent)_18%,transparent)]"
                  : "border-line bg-panel hover:border-muted",
              )}
            >
              <span className={cn("font-mono text-lg leading-none", on ? "text-accent" : "text-muted")} aria-hidden>
                {m.icon}
              </span>
              <span className="text-sm font-bold leading-tight">{m.label}</span>
              <span className="text-[11px] leading-tight text-muted">{m.tagline}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 min-h-10 text-sm leading-snug text-muted">{MODES[value].description}</p>
    </div>
  );
}
