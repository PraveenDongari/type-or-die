export interface DailyModifier {
  id: string;
  name: string;
  desc: string;
  speedMul: number;
  tierBonus: number;
  ghostBoost: number;
  goldBoost: number;
  spawnMul: number;
}

const base = { speedMul: 1, tierBonus: 0, ghostBoost: 0, goldBoost: 0, spawnMul: 1 };

/** One twist per day, chosen from the date seed. */
export const DAILY_MODIFIERS: DailyModifier[] = [
  { ...base, id: "lightning", name: "Lightning Storm", desc: "Words fall 20% faster", speedMul: 1.2 },
  { ...base, id: "haunted", name: "Haunted Night", desc: "Ghost words everywhere", ghostBoost: 0.22 },
  { ...base, id: "marathon", name: "Long Haul", desc: "Longer words than usual", tierBonus: 0.9 },
  { ...base, id: "goldrush", name: "Gold Rush", desc: "Loads of bonus words", goldBoost: 0.2 },
  { ...base, id: "rush", name: "Rush Hour", desc: "Words arrive 20% quicker", spawnMul: 0.8 },
];

export const DAILY_SCRIPT_LENGTH = 40;
export const DAILY_BOSS_HP = 4;
