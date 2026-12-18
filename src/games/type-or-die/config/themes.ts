export interface ThemeColors {
  bg: string;
  bg2: string;
  panel: string;
  line: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  danger: string;
  good: string;
  gold: string;
  ice: string;
}

export interface ThemeDef {
  id: string;
  name: string;
  dark: boolean;
  colors: ThemeColors;
  /** Achievement id that unlocks this theme (skill-based, never time-based). */
  unlockedBy?: string;
  unlockHint?: string;
}

export const THEMES: ThemeDef[] = [
  {
    id: "arcade",
    name: "Arcade",
    dark: true,
    colors: {
      bg: "#0b0d1a",
      bg2: "#12152b",
      panel: "#181c38",
      line: "#2a2f5a",
      ink: "#e8eaff",
      muted: "#8a90c0",
      accent: "#22e6c7",
      accent2: "#ff4fa3",
      danger: "#ff3b5c",
      good: "#5dff8f",
      gold: "#ffd23f",
      ice: "#6cc8ff",
    },
  },
  {
    id: "paper",
    name: "Paper",
    dark: false,
    colors: {
      bg: "#f6f3ec",
      bg2: "#ece7db",
      panel: "#ffffff",
      line: "#d8d0bd",
      ink: "#1d1b16",
      muted: "#7a7360",
      accent: "#0f766e",
      accent2: "#c2255c",
      danger: "#d6293e",
      good: "#2f9e44",
      gold: "#c99700",
      ice: "#1c7ed6",
    },
  },
  {
    id: "terminal",
    name: "Terminal",
    dark: true,
    unlockedBy: "wpm_30",
    unlockHint: "Reach 30 WPM in a run",
    colors: {
      bg: "#030a05",
      bg2: "#07140a",
      panel: "#0a1c0f",
      line: "#14532d",
      ink: "#b7ffcb",
      muted: "#4c9a68",
      accent: "#39ff6a",
      accent2: "#c6ff3d",
      danger: "#ff4d4d",
      good: "#39ff6a",
      gold: "#f5e663",
      ice: "#6ad7ff",
    },
  },
  {
    id: "ice",
    name: "Glacier",
    dark: true,
    unlockedBy: "combo_25",
    unlockHint: "Reach a 25 combo",
    colors: {
      bg: "#071a26",
      bg2: "#0b2535",
      panel: "#0f3047",
      line: "#1e5578",
      ink: "#e6f6ff",
      muted: "#7fb2cf",
      accent: "#5ad1ff",
      accent2: "#a78bfa",
      danger: "#ff5470",
      good: "#6dffb3",
      gold: "#ffe08a",
      ice: "#9fe5ff",
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    dark: true,
    unlockedBy: "score_5000",
    unlockHint: "Score 5,000 in a run",
    colors: {
      bg: "#1b0f1f",
      bg2: "#26132b",
      panel: "#321a38",
      line: "#5a2d58",
      ink: "#ffe9dc",
      muted: "#c192a8",
      accent: "#ff8a3d",
      accent2: "#ff4f8b",
      danger: "#ff3355",
      good: "#8dff9b",
      gold: "#ffd166",
      ice: "#7fd1ff",
    },
  },
  {
    id: "royal",
    name: "Royal",
    dark: true,
    unlockedBy: "boss_1",
    unlockHint: "Defeat a boss",
    colors: {
      bg: "#120a24",
      bg2: "#1a1033",
      panel: "#231545",
      line: "#43307a",
      ink: "#f3ecff",
      muted: "#a592d6",
      accent: "#ffc83d",
      accent2: "#b36bff",
      danger: "#ff4466",
      good: "#66ffa8",
      gold: "#ffd75e",
      ice: "#7cc4ff",
    },
  },
  {
    id: "crimson",
    name: "Crimson",
    dark: true,
    unlockedBy: "daily_done",
    unlockHint: "Finish a Daily Challenge",
    colors: {
      bg: "#14070a",
      bg2: "#1e0b10",
      panel: "#2a1017",
      line: "#5a1f2d",
      ink: "#ffe6ea",
      muted: "#c88593",
      accent: "#ff3b5c",
      accent2: "#ffb347",
      danger: "#ff7a1a",
      good: "#7dffa0",
      gold: "#ffd166",
      ice: "#7fd1ff",
    },
  },
];

export const DEFAULT_THEME_ID = "arcade";

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Pushes a theme's colours into CSS custom properties. */
export function applyTheme(theme: ThemeDef): void {
  const root = document.documentElement;
  const c = theme.colors;
  root.style.setProperty("--c-bg", c.bg);
  root.style.setProperty("--c-bg2", c.bg2);
  root.style.setProperty("--c-panel", c.panel);
  root.style.setProperty("--c-line", c.line);
  root.style.setProperty("--c-ink", c.ink);
  root.style.setProperty("--c-muted", c.muted);
  root.style.setProperty("--c-accent", c.accent);
  root.style.setProperty("--c-accent2", c.accent2);
  root.style.setProperty("--c-danger", c.danger);
  root.style.setProperty("--c-good", c.good);
  root.style.setProperty("--c-gold", c.gold);
  root.style.setProperty("--c-ice", c.ice);
  root.style.colorScheme = theme.dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", c.bg);
}
