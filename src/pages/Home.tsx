import { useEffect, useMemo, type ReactNode } from "react";
import { Header } from "../components/Header";
import { DifficultySelector } from "../components/DifficultySelector";
import { HowToPlay } from "../components/HowToPlay";
import { Logo } from "../components/Logo";
import { ModeSelector } from "../components/ModeSelector";
import { ThemePicker } from "../components/ThemePicker";
import { TrophyCase } from "../components/TrophyCase";
import { ACHIEVEMENTS } from "../games/type-or-die/config/achievements";
import { DIFFICULTIES, type DifficultyId } from "../games/type-or-die/config/difficulty";
import { MODES, type ModeId } from "../games/type-or-die/config/modes";
import { buildDailyChallenge } from "../games/type-or-die/word-generator/dailyChallenge";
import { getDailyKey } from "../games/type-or-die/word-generator/rng";
import { unlockedCount } from "../services/achievementService";
import { getBest, getBestWpm, getDailyRecord } from "../services/scoreService";
import { formatNumber, getLifetimeSummary } from "../services/statisticsService";
import { storage } from "../services/storageService";

interface HomeProps {
  mode: ModeId;
  difficulty: DifficultyId;
  themeId: string;
  muted: boolean;
  onMode: (m: ModeId) => void;
  onDifficulty: (d: DifficultyId) => void;
  onTheme: (id: string) => void;
  onToggleMute: () => void;
  onPlay: () => void;
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-muted">{label}</div>
      <div className="font-mono text-2xl font-black tabular-nums leading-tight text-accent">{value}</div>
      {sub && <div className="truncate text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

function Section({
  title,
  children,
  open,
  badge,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
  badge?: string;
}) {
  return (
    <details open={open} className="group rounded-2xl border border-line bg-panel/60">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-mono text-xs font-black uppercase tracking-widest text-muted marker:hidden hover:text-ink">
        <span>{title}</span>
        <span className="flex items-center gap-2">
          {badge && <span className="rounded-full bg-bg2 px-2 py-0.5 text-[10px] text-ink">{badge}</span>}
          <span className="transition group-open:rotate-180" aria-hidden>
            ▾
          </span>
        </span>
      </summary>
      <div className="border-t border-line px-4 py-3">{children}</div>
    </details>
  );
}

export default function Home({
  mode,
  difficulty,
  themeId,
  muted,
  onMode,
  onDifficulty,
  onTheme,
  onToggleMute,
  onPlay,
}: HomeProps) {
  const cfg = MODES[mode];
  const effectiveDiff = cfg.fixedDifficulty ?? difficulty;
  const best = getBest(mode, effectiveDiff);
  const bestWpm = getBestWpm();
  const life = getLifetimeSummary();
  const seenIntro = storage.get().settings.seenIntro;
  const dailyKey = getDailyKey();
  const daily = useMemo(
    () => buildDailyChallenge(dailyKey, DIFFICULTIES.normal, MODES.daily.wordsPerWave),
    [dailyKey],
  );
  const dailyRec = getDailyRecord(dailyKey);

  // Enter starts the game (only when nothing else has focus, so buttons keep working).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.repeat && document.activeElement === document.body) onPlay();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPlay]);

  const resetAll = () => {
    if (window.confirm("Erase all saved scores, achievements and settings from this device?")) {
      storage.reset();
      window.location.reload();
    }
  };

  return (
    <div className="thin-scroll h-full overflow-y-auto">
      <Header muted={muted} onToggleMute={onToggleMute} showLogo={false} />
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pb-10">
        <section className="flex flex-col items-center gap-4 pt-1 text-center">
          <Logo size="xl" />
          <p className="max-w-md text-sm text-muted sm:text-base">
            Words fall. Type them before they hit the red zone. Survive, chain combos and beat your best.
          </p>
          <button
            type="button"
            onClick={onPlay}
            className="animate-glow mt-1 h-16 w-full max-w-xs rounded-2xl bg-accent font-mono text-2xl font-black uppercase tracking-widest text-bg shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          >
            ▶ Play
          </button>
          <p className="hidden text-xs text-muted sm:block">
            Press <kbd className="rounded border border-line bg-bg2 px-1.5 font-mono">Enter</kbd> to start
          </p>
        </section>

        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Personal records">
          <Tile label="Best WPM" value={bestWpm > 0 ? String(Math.round(bestWpm)) : "—"} sub="any mode" />
          <Tile
            label="Best score"
            value={best ? formatNumber(best.score) : "—"}
            sub={`${cfg.label} · ${DIFFICULTIES[effectiveDiff].label}`}
          />
          <Tile label="Best combo" value={best ? String(best.maxCombo) : "—"} sub="this mode" />
          <Tile
            label="Accuracy"
            value={life.games > 0 ? `${life.accuracy.toFixed(0)}%` : "—"}
            sub={life.games > 0 ? `${life.games} game${life.games === 1 ? "" : "s"} played` : "no games yet"}
          />
        </section>

        <section className="space-y-2">
          <h2 className="font-mono text-xs font-black uppercase tracking-widest text-muted">Game mode</h2>
          <ModeSelector value={mode} onChange={onMode} />
          {mode === "daily" && (
            <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-sm">
              <div className="font-bold text-gold">
                ★ Today · {dailyKey} (UTC) · {daily.modifier.name}
              </div>
              <div className="text-muted">
                Today's twist: {daily.modifier.desc}.{" "}
                {dailyRec
                  ? `Your best today: ${formatNumber(dailyRec.score)}${dailyRec.completed ? " (completed)" : ""} · ${dailyRec.attempts} attempt${dailyRec.attempts === 1 ? "" : "s"}.`
                  : "You haven't played today's challenge yet."}
              </div>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h2 className="font-mono text-xs font-black uppercase tracking-widest text-muted">Difficulty</h2>
          <DifficultySelector value={difficulty} onChange={onDifficulty} locked={cfg.fixedDifficulty} />
        </section>

        <Section title="How to play" open={!seenIntro}>
          <HowToPlay />
        </Section>

        <Section title="Achievements" badge={`${unlockedCount()}/${ACHIEVEMENTS.length}`}>
          <TrophyCase />
        </Section>

        <Section title="Visual themes">
          <p className="mb-2 text-xs text-muted">Unlocked by skill (scores, combos, bosses), never by hours played.</p>
          <ThemePicker value={themeId} onChange={onTheme} />
        </Section>

        <footer className="flex flex-col items-center gap-1 pt-2 text-center text-xs text-muted">
          <p>No account needed. Your progress is saved in this browser only.</p>
          <button type="button" onClick={resetAll} className="underline underline-offset-2 hover:text-danger">
            Reset saved progress
          </button>
        </footer>
      </div>
    </div>
  );
}
