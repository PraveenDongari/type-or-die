export interface ToastItem {
  id: number;
  icon: string;
  title: string;
  desc: string;
}

/** Small non-blocking toasts at the top of the playfield (never over the input). */
export function AchievementToasts({ toasts }: { toasts: ToastItem[] }) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-2 z-10 flex flex-col items-center gap-1.5 px-3"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-slide-down flex w-full max-w-xs items-center gap-3 rounded-xl border border-gold/60 bg-panel/95 px-3 py-2 shadow-lg"
        >
          <span className="text-2xl" aria-hidden>
            {t.icon}
          </span>
          <div className="min-w-0">
            <div className="font-mono text-[10px] font-black uppercase tracking-widest text-gold">
              Achievement unlocked
            </div>
            <div className="truncate text-sm font-bold">{t.title}</div>
            <div className="truncate text-xs text-muted">{t.desc}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
