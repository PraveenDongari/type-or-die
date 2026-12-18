import { ACHIEVEMENTS } from "../games/type-or-die/config/achievements";
import { THEMES } from "../games/type-or-die/config/themes";
import { isUnlocked } from "../services/achievementService";
import { cn } from "../utils/cn";

export function TrophyCase() {
  return (
    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
      {ACHIEVEMENTS.map((a) => {
        const done = isUnlocked(a.id);
        const theme = THEMES.find((t) => t.unlockedBy === a.id);
        return (
          <li
            key={a.id}
            className={cn(
              "flex items-center gap-3 rounded-lg border px-3 py-2",
              done ? "border-gold/50 bg-gold/10" : "border-line bg-bg2 opacity-70",
            )}
          >
            <span className={cn("text-xl", !done && "grayscale")} aria-hidden>
              {done ? a.icon : "🔒"}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold">{a.name}</span>
              <span className="block truncate text-xs text-muted">
                {a.desc}
                {theme ? ` · unlocks ${theme.name} theme` : ""}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
