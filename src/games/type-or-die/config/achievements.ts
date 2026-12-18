import type { DifficultyId } from "./difficulty";
import type { ModeId } from "./modes";

export interface AchievementContext {
  /** true once a run has ended - gates WPM / accuracy based goals. */
  final: boolean;
  mode: ModeId;
  difficulty: DifficultyId;
  score: number;
  wpm: number;
  accuracy: number;
  words: number;
  errors: number;
  maxCombo: number;
  wave: number;
  bosses: number;
  survivalMs: number;
  completed: boolean;
  lifetimeWords: number;
  lifetimeBosses: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  test: (c: AchievementContext) => boolean;
}

const solid = (c: AchievementContext) =>
  c.final && c.words >= 15 && c.survivalMs >= 20000;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_word", name: "First Blood", desc: "Destroy your first word", icon: "🎯", test: (c) => c.words >= 1 },
  { id: "combo_10", name: "Heating Up", desc: "Reach a 10 combo", icon: "🔥", test: (c) => c.maxCombo >= 10 },
  { id: "combo_25", name: "On Fire", desc: "Reach a 25 combo", icon: "⚡", test: (c) => c.maxCombo >= 25 },
  { id: "combo_50", name: "Unstoppable", desc: "Reach a 50 combo", icon: "💥", test: (c) => c.maxCombo >= 50 },
  { id: "combo_100", name: "Legend", desc: "Reach a 100 combo", icon: "👑", test: (c) => c.maxCombo >= 100 },
  { id: "wpm_30", name: "Warm Fingers", desc: "30 WPM in a run", icon: "⌨️", test: (c) => solid(c) && c.wpm >= 30 },
  { id: "wpm_50", name: "Quick Hands", desc: "50 WPM in a run", icon: "🚀", test: (c) => solid(c) && c.wpm >= 50 },
  { id: "wpm_80", name: "Speed Demon", desc: "80 WPM in a run", icon: "😈", test: (c) => solid(c) && c.wpm >= 80 },
  { id: "acc_95", name: "Sharpshooter", desc: "95%+ accuracy over 25+ words", icon: "🎖️", test: (c) => c.final && c.words >= 25 && c.accuracy >= 95 },
  { id: "flawless", name: "Flawless", desc: "20+ words with zero typos", icon: "💎", test: (c) => c.final && c.words >= 20 && c.errors === 0 },
  { id: "score_1000", name: "Four Digits", desc: "Score 1,000 in a run", icon: "🥉", test: (c) => c.score >= 1000 },
  { id: "score_5000", name: "High Roller", desc: "Score 5,000 in a run", icon: "🥈", test: (c) => c.score >= 5000 },
  { id: "score_20000", name: "Arcade Royalty", desc: "Score 20,000 in a run", icon: "🥇", test: (c) => c.score >= 20000 },
  { id: "boss_1", name: "Boss Slayer", desc: "Defeat a boss", icon: "☠️", test: (c) => c.bosses >= 1 },
  { id: "boss_5", name: "Boss Hunter", desc: "Defeat 5 bosses in total", icon: "🗡️", test: (c) => c.lifetimeBosses >= 5 },
  { id: "survive_120", name: "Two-Minute Warning", desc: "Survive 2 minutes in one run", icon: "🛡️", test: (c) => c.mode !== "timeattack" && c.survivalMs >= 120000 },
  { id: "ta_30", name: "Time Lord", desc: "30 words in a Time Attack", icon: "⏱️", test: (c) => c.final && c.mode === "timeattack" && c.words >= 30 },
  { id: "daily_done", name: "Daily Driver", desc: "Finish a Daily Challenge", icon: "★", test: (c) => c.mode === "daily" && c.completed },
  { id: "hard_wave5", name: "Nerves of Steel", desc: "Reach wave 5 on Hard or Expert", icon: "🧊", test: (c) => (c.difficulty === "hard" || c.difficulty === "expert") && c.wave >= 5 },
  { id: "words_100", name: "Centurion", desc: "Destroy 100 words in total", icon: "💯", test: (c) => c.lifetimeWords >= 100 },
  { id: "words_1000", name: "Wordsmith", desc: "Destroy 1,000 words in total", icon: "📚", test: (c) => c.lifetimeWords >= 1000 },
];
