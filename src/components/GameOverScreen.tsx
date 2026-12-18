import { useEffect, useRef, type ReactNode } from "react";
import type { AchievementDef } from "../games/type-or-die/config/achievements";
import { DIFFICULTIES } from "../games/type-or-die/config/difficulty";
import { MODES } from "../games/type-or-die/config/modes";
import type { ThemeDef } from "../games/type-or-die/config/themes";
import type { RunResult } from "../games/type-or-die/entities/types";
import type { RunSummary } from "../services/scoreService";
import { formatNumber, formatTime } from "../services/statisticsService";
import { cn } from "../utils/cn";

interface GameOverScreenProps {
  result: RunResult;
  summary: RunSummary;
  unlocked: AchievementDef[];
  newThemes: ThemeDef[];
  canRevive: boolean;
  adBusy: boolean;
  adMessage: string | null;
  onWatchAd: () => void;
  onRestart: () => void;
  onHome: () => void;
}

function Delta({ value, unit = "", invert = false }: { value: number | null; unit?: string; invert?: boolean }) {
  if (value === null) return null;
  if (value === 0) return <span className="text-muted">±0{unit}</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={cn("font-bold", good ? "text-good" : "text-danger")}>
      {value > 0 ? "+" : "−"}
      {formatNumber(Math.abs(value))}
      {unit}
    </span>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-bg2 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</div>
      <div className="font-mono text-xl font-black tabular-nums leading-tight">{value}</div>
      {sub && <div className="text-[11px] leading-tight text-muted">{sub}</div>}
    </div>
  );
}

const TITLES: Record<RunResult["reason"], string> = {
  lives: "GAME OVER",
  time: "TIME'S UP",
  complete: "CHALLENGE COMPLETE",
};

export function GameOverScreen({
  result: r,
  summary: s,
  unlocked,
  newThemes,
  canRevive,
  adBusy,
  adMessage,
  onWatchAd,
  onRestart,
  onHome,
}: GameOverScreenProps) {
  const mode = MODES[r.mode];
  const diff = DIFFICULTIES[r.difficulty];
  const improved = s.isNewBest && !s.isFirst;
  const scrollRef = useRef<HTMLDivElement>(null);
  const restartRef = useRef<HTMLButtonElement>(null);

  // Focus "Play again" (Enter restarts) without letting the browser scroll the panel.
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
    restartRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div ref={scrollRef} className="thin-scroll absolute inset-0 z-30 overflow-y-auto bg-bg/95 backdrop-blur-sm">
      <div className="animate-pop mx-auto flex w-full max-w-xl flex-col gap-3 p-4">
        <div className="text-center">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
            {mode.label} · {diff.label}
          </div>
          <h2
            className={cn(
              "font-mono text-3xl font-black tracking-tight sm:text-4xl",
              r.reason === "complete" ? "text-good" : r.reason === "time" ? "text-gold" : "text-danger",
            )}
          >
            {TITLES[r.reason]}
          </h2>
        </div>

        {(s.isNewBest || s.isFirst) && r.score > 0 && (
          <div className="mx-auto rounded-full border border-gold bg-gold/15 px-4 py-1 font-mono text-xs font-black uppercase tracking-widest text-gold">
            🏆 {s.isFirst ? "First record set" : "New personal best"}
          </div>
        )}

        <div className="rounded-2xl border border-line bg-panel p-4 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-muted">Final score</div>
          <div className="font-mono text-5xl font-black tabular-nums text-accent">{formatNumber(r.score)}</div>
          <div className="mt-1 text-xs text-muted">
            {s.isFirst ? (
              "This is your first run in this mode and difficulty."
            ) : improved ? (
              <>
                Previous best {formatNumber(s.prevBestScore ?? 0)} · <Delta value={s.scoreDelta} />
              </>
            ) : (
              <>
                Personal best {formatNumber(s.bestScore)} · this run <Delta value={s.scoreDelta} /> vs best
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat
            label="Speed"
            value={`${Math.round(r.wpm)} WPM`}
            sub={
              s.prevBestWpm !== null && s.prevBestWpm > 0 ? (
                <>
                  Best {Math.round(Math.max(s.bestWpm, r.wpm))} · <Delta value={s.wpmDelta} />
                </>
              ) : undefined
            }
          />
          <Stat label="Accuracy" value={`${r.accuracy.toFixed(1)}%`} />
          <Stat label="Words completed" value={String(r.words)} sub={`${r.missed} missed`} />
          <Stat label="Longest combo" value={String(r.maxCombo)} />
          <Stat label="Correct chars" value={formatNumber(r.correctChars)} />
          <Stat label="Incorrect chars" value={formatNumber(r.incorrectChars)} />
          <Stat label="Survival time" value={formatTime(r.survivalMs / 1000)} />
          <Stat
            label={r.mode === "timeattack" ? "Waves" : "Wave / Bosses"}
            value={r.mode === "timeattack" ? String(r.wave) : `${r.wave} / ${r.bosses}`}
          />
        </div>

        {s.daily && (
          <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-sm">
            <span className="font-bold text-gold">★ Daily {r.dailyKey}</span>{" "}
            <span className="text-muted">
              · best today {formatNumber(s.daily.bestToday)} · attempt {s.daily.attempts}
            </span>
          </div>
        )}

        {(unlocked.length > 0 || newThemes.length > 0) && (
          <div className="rounded-xl border border-line bg-bg2 p-3">
            <div className="mb-1.5 font-mono text-[10px] font-black uppercase tracking-widest text-gold">
              Unlocked this run
            </div>
            <ul className="flex flex-wrap gap-1.5">
              {unlocked.map((a) => (
                <li key={a.id} className="rounded-full border border-line bg-panel px-2.5 py-1 text-xs" title={a.desc}>
                  {a.icon} {a.name}
                </li>
              ))}
              {newThemes.map((t) => (
                <li key={t.id} className="rounded-full border border-accent/50 bg-accent/10 px-2.5 py-1 text-xs text-accent">
                  🎨 Theme: {t.name}
                </li>
              ))}
            </ul>
          </div>
        )}

        {canRevive && (
          <div className="rounded-xl border border-line bg-bg2 p-3">
            <button
              type="button"
              onClick={onWatchAd}
              disabled={adBusy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-good/60 bg-good/10 text-sm font-bold text-good transition hover:bg-good/20 disabled:opacity-60"
            >
              <span aria-hidden>▶</span>
              {adBusy ? "Loading ad…" : "Watch Ad – Get 1 Extra Life"}
            </button>
            <p className="mt-1.5 text-center text-[11px] leading-snug text-muted">
              Optional. One extra life per game, granted only after the ad is completed.
            </p>
            {adMessage && (
              <p role="status" className="mt-1.5 rounded-md bg-danger/10 px-2 py-1.5 text-center text-xs text-danger">
                {adMessage}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-2 pb-2">
          <button
            ref={restartRef}
            type="button"
            onClick={onRestart}
            className="h-14 rounded-xl bg-accent font-mono text-lg font-black uppercase tracking-wider text-bg transition hover:brightness-110 active:scale-[0.98]"
          >
            ↻ Play again
          </button>
          <button
            type="button"
            onClick={onHome}
            className="h-14 rounded-xl border border-line bg-panel px-5 text-sm font-bold transition hover:border-accent"
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
