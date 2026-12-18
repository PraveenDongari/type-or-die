import { useCallback, useEffect, useMemo, useState } from "react";
import { AdSlot } from "./components/AdSlot";
import { DIFFICULTIES, type DifficultyId } from "./games/type-or-die/config/difficulty";
import { MODES, type ModeId } from "./games/type-or-die/config/modes";
import { applyTheme, DEFAULT_THEME_ID, getTheme } from "./games/type-or-die/config/themes";
import { audio } from "./games/type-or-die/engine/AudioEngine";
import { useViewportHeight } from "./hooks/useViewportHeight";
import Game from "./pages/Game";
import Home from "./pages/Home";
import { isThemeUnlocked } from "./services/achievementService";
import { storage } from "./services/storageService";
import { primeKeyboard } from "./utils/device";

type Screen = "home" | "game";

/**
 * App shell: [ad slot] [screen] [ad slot].
 * The two banner slots are fixed-size flex children outside the screen area,
 * so nothing can ever overlap the game or the typing input.
 */
export default function App() {
  useViewportHeight();

  const saved = storage.get().settings;
  const [screen, setScreen] = useState<Screen>("home");
  const [mode, setModeState] = useState<ModeId>(saved.mode in MODES ? saved.mode : "classic");
  const [difficulty, setDifficultyState] = useState<DifficultyId>(
    saved.difficulty in DIFFICULTIES ? saved.difficulty : "normal",
  );
  const [muted, setMuted] = useState(saved.muted);
  const [themeId, setThemeId] = useState(() => {
    const t = getTheme(saved.theme);
    return isThemeUnlocked(t) ? t.id : DEFAULT_THEME_ID;
  });

  const theme = useMemo(() => getTheme(themeId), [themeId]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    audio.setMuted(muted);
  }, [muted]);

  const setMode = useCallback((m: ModeId) => {
    setModeState(m);
    storage.update((d) => {
      d.settings.mode = m;
    });
  }, []);

  const setDifficulty = useCallback((x: DifficultyId) => {
    setDifficultyState(x);
    storage.update((d) => {
      d.settings.difficulty = x;
    });
  }, []);

  const changeTheme = useCallback((id: string) => {
    setThemeId(id);
    storage.update((d) => {
      d.settings.theme = id;
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      storage.update((d) => {
        d.settings.muted = next;
      });
      return next;
    });
  }, []);

  const play = useCallback(() => {
    audio.unlock();
    primeKeyboard();
    storage.update((d) => {
      d.settings.seenIntro = true;
    });
    setScreen("game");
  }, []);

  const goHome = useCallback(() => setScreen("home"), []);

  return (
    <div
      className="fixed inset-x-0 flex flex-col overflow-hidden bg-bg text-ink"
      style={{ top: "var(--app-top)", height: "var(--app-h)" }}
    >
      <AdSlot position="top" />
      <main className="relative flex min-h-0 flex-1 flex-col">
        {screen === "home" ? (
          <Home
            mode={mode}
            difficulty={difficulty}
            themeId={themeId}
            muted={muted}
            onMode={setMode}
            onDifficulty={setDifficulty}
            onTheme={changeTheme}
            onToggleMute={toggleMute}
            onPlay={play}
          />
        ) : (
          <Game
            mode={mode}
            difficulty={difficulty}
            colors={theme.colors}
            muted={muted}
            onHome={goHome}
            onToggleMute={toggleMute}
          />
        )}
      </main>
      <AdSlot position="bottom" />
    </div>
  );
}
