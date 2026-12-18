import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AchievementToasts, type ToastItem } from "../components/AchievementToasts";
import { GameCanvas } from "../components/GameCanvas";
import { GameOverScreen } from "../components/GameOverScreen";
import { PauseOverlay } from "../components/PauseOverlay";
import { ScoreBoard } from "../components/ScoreBoard";
import { TypingInput } from "../components/TypingInput";
import type { AchievementDef } from "../games/type-or-die/config/achievements";
import type { DifficultyId } from "../games/type-or-die/config/difficulty";
import type { ModeId } from "../games/type-or-die/config/modes";
import { THEMES, type ThemeColors, type ThemeDef } from "../games/type-or-die/config/themes";
import type { HudSnapshot, RunResult } from "../games/type-or-die/entities/types";
import { audio } from "../games/type-or-die/engine/AudioEngine";
import { GameEngine } from "../games/type-or-die/engine/GameEngine";
import { showRewardedAd } from "../services/adService";
import { evaluateAchievements } from "../services/achievementService";
import { submitRun, type RunSummary } from "../services/scoreService";
import { isCoarsePointer, newSessionId, prefersReducedMotion } from "../utils/device";

interface GameProps {
  mode: ModeId;
  difficulty: DifficultyId;
  colors: ThemeColors;
  muted: boolean;
  onHome: () => void;
  onToggleMute: () => void;
}

interface OverState {
  result: RunResult;
  summary: RunSummary;
  canRevive: boolean;
  unlocked: AchievementDef[];
  themes: ThemeDef[];
}

const focusOpts: FocusOptions = { preventScroll: true };

export default function Game({ mode, difficulty, colors, muted, onHome, onToggleMute }: GameProps) {
  const [runId, setRunId] = useState(0);
  const [engine, setEngine] = useState<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [value, setValue] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [focused, setFocused] = useState(false);
  const [over, setOver] = useState<OverState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [adBusy, setAdBusy] = useState(false);
  const [adMessage, setAdMessage] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const unlockedRef = useRef<AchievementDef[]>([]);
  const toastId = useRef(0);
  const coarse = useMemo(() => isCoarsePointer(), []);

  useEffect(() => {
    audio.setMuted(muted);
  }, [muted]);

  const focusInput = useCallback(() => inputRef.current?.focus(focusOpts), []);

  /** Tapping the playfield refocuses the input, but never while paused / game over. */
  const activate = useCallback(() => {
    const p = engineRef.current?.phase;
    if (p === "playing" || p === "ready") inputRef.current?.focus(focusOpts);
  }, []);

  const announce = useCallback((fresh: AchievementDef[], toast: boolean) => {
    unlockedRef.current = [...unlockedRef.current, ...fresh];
    if (!toast) return;
    audio.play("unlock");
    for (const a of fresh) {
      const id = ++toastId.current;
      const theme = THEMES.find((t) => t.unlockedBy === a.id);
      setToasts((t) => [
        ...t.slice(-2),
        { id, icon: a.icon, title: a.name, desc: theme ? `${a.desc} · ${theme.name} theme unlocked` : a.desc },
      ]);
      window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
    }
  }, []);

  // ---- create / re-create the engine (new run)
  useEffect(() => {
    unlockedRef.current = [];
    setOver(null);
    setAdBusy(false);
    setAdMessage(null);
    setValue("");
    setToasts([]);

    const eng: GameEngine = new GameEngine({
      mode,
      difficulty,
      sessionId: newSessionId(),
      audio,
      colors,
      reducedMotion: prefersReducedMotion(),
      onHud: (s) => {
        setHud(s);
        if (s.phase !== "playing") return;
        // live achievements (WPM / accuracy goals only count once a run is over)
        const fresh = evaluateAchievements(
          {
            mode,
            difficulty: eng.diff.id,
            score: s.score,
            wpm: s.wpm,
            accuracy: s.accuracy,
            words: s.words,
            errors: s.errors,
            maxCombo: s.maxCombo,
            wave: s.wave,
            bosses: s.bosses,
            survivalMs: s.elapsed * 1000,
            completed: false,
          },
          false,
        );
        if (fresh.length) announce(fresh, true);
      },
      onInput: (v) => setValue(v),
      onGameOver: (result, canRevive) => {
        const summary = submitRun(result);
        const fresh = evaluateAchievements({ ...result, errors: result.incorrectChars }, true);
        if (fresh.length) announce(fresh, false);
        const unlocked = unlockedRef.current;
        const themes = THEMES.filter((t) => t.unlockedBy && unlocked.some((a) => a.id === t.unlockedBy));
        setOver({ result, summary, canRevive, unlocked, themes });
        inputRef.current?.blur();
      },
    });
    engineRef.current = eng;
    setEngine(eng);
    setHud(eng.snapshot());
    inputRef.current?.focus(focusOpts);
    const raf = requestAnimationFrame(() => inputRef.current?.focus(focusOpts));

    return () => {
      cancelAnimationFrame(raf);
      eng.destroy();
      if (engineRef.current === eng) engineRef.current = null;
    };
  }, [runId, mode, difficulty, colors, announce]);

  // ---- controls
  const pause = useCallback(() => {
    engineRef.current?.pause();
    inputRef.current?.blur();
  }, []);

  const resume = useCallback(() => {
    engineRef.current?.resume();
    inputRef.current?.focus(focusOpts);
  }, []);

  const restart = useCallback(() => {
    inputRef.current?.focus(focusOpts); // inside the click gesture, so mobile keyboards stay open
    audio.unlock();
    setRunId((n) => n + 1);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (eng.phase === "paused") resume();
        else if (eng.phase === "playing" || eng.phase === "ready") pause();
        return;
      }
      const live = eng.phase === "playing" || eng.phase === "ready";
      if (live && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (document.activeElement !== inputRef.current) inputRef.current?.focus(focusOpts);
      }
    };
    const onVisibility = () => {
      if (document.hidden) engineRef.current?.pause();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pause, resume]);

  const handleChange = (raw: string) => {
    const eng = engineRef.current;
    if (!eng) return;
    const errorsBefore = eng.errors;
    const next = eng.input(raw);
    if (eng.errors > errorsBefore) setErrorTick((n) => n + 1);
    setValue(next);
  };

  // ---- optional rewarded ad: only ever started by this explicit button
  const watchAd = async () => {
    const eng = engineRef.current;
    if (!eng || adBusy || !over?.canRevive) return;
    setAdBusy(true);
    setAdMessage(null);
    const res = await showRewardedAd();
    setAdBusy(false);
    if (engineRef.current !== eng) return; // player restarted / left meanwhile
    if (res.status === "completed" && eng.revive()) {
      setOver(null);
      focusInput();
    } else if (res.status === "completed") {
      setAdMessage("The extra life is no longer available for this game.");
    } else {
      setAdMessage(res.message);
    }
  };

  const phase = hud?.phase;
  const showTapHint = coarse && !focused && (phase === "playing" || phase === "ready");

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {hud && <ScoreBoard hud={hud} onPause={pause} />}

      {engine ? (
        <GameCanvas engine={engine} onActivate={activate}>
          <AchievementToasts toasts={toasts} />
          {showTapHint && (
            <div className="pointer-events-none absolute inset-x-0 bottom-[17%] z-10 flex justify-center">
              <span className="animate-pop rounded-full border border-accent bg-bg/90 px-4 py-1.5 font-mono text-xs font-black uppercase tracking-widest text-accent">
                ⌨ Tap to type
              </span>
            </div>
          )}
          {phase === "paused" && (
            <PauseOverlay
              muted={muted}
              onResume={resume}
              onRestart={restart}
              onHome={onHome}
              onToggleMute={onToggleMute}
            />
          )}
        </GameCanvas>
      ) : (
        <div className="flex-1" />
      )}

      <TypingInput
        ref={inputRef}
        value={value}
        onChange={handleChange}
        errorTick={errorTick}
        onFocusChange={setFocused}
        placeholder={phase === "ready" ? "get ready…" : phase === "paused" ? "paused" : "type here…"}
      />

      {over && (
        <GameOverScreen
          result={over.result}
          summary={over.summary}
          unlocked={over.unlocked}
          newThemes={over.themes}
          canRevive={over.canRevive}
          adBusy={adBusy}
          adMessage={adMessage}
          onWatchAd={watchAd}
          onRestart={restart}
          onHome={onHome}
        />
      )}
    </div>
  );
}
