import { THEMES } from "../games/type-or-die/config/themes";
import { isThemeUnlocked } from "../services/achievementService";
import { cn } from "../utils/cn";

interface ThemePickerProps {
  value: string;
  onChange: (id: string) => void;
}

export function ThemePicker({ value, onChange }: ThemePickerProps) {
  return (
    <div role="radiogroup" aria-label="Visual theme" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {THEMES.map((t) => {
        const open = isThemeUnlocked(t);
        const on = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={!open}
            onClick={() => onChange(t.id)}
            title={open ? t.name : `Locked: ${t.unlockHint}`}
            className={cn(
              "flex items-center gap-2 rounded-lg border-2 p-2 text-left transition",
              on ? "border-accent bg-accent/10" : "border-line bg-panel hover:border-muted",
              !open && "opacity-60",
            )}
          >
            <span
              className="relative h-8 w-8 shrink-0 overflow-hidden rounded-md border border-line"
              style={{ background: t.colors.bg }}
              aria-hidden
            >
              <span className="absolute bottom-0 left-0 h-3 w-full" style={{ background: t.colors.danger, opacity: 0.55 }} />
              <span className="absolute left-1 top-1.5 h-2 w-4 rounded-sm" style={{ background: t.colors.accent }} />
              <span className="absolute left-2 top-4 h-1.5 w-3 rounded-sm" style={{ background: t.colors.accent2 }} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold leading-tight">{t.name}</span>
              <span className="block truncate text-[10px] leading-tight text-muted">
                {open ? (on ? "Active" : "Unlocked") : `🔒 ${t.unlockHint}`}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
