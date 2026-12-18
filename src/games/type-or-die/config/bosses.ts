export type BossChallenge = "swarm" | "fog" | "rage" | "regen";

export interface BossDef {
  id: string;
  name: string;
  glyph: string;
  challenge: BossChallenge;
  tagline: string;
}

/** Every boss has a unique mechanic on top of "type the phrase". */
export const BOSSES: BossDef[] = [
  {
    id: "hive",
    name: "The Hive Queen",
    glyph: "🐝",
    challenge: "swarm",
    tagline: "Summons minion words while you fight",
  },
  {
    id: "fog",
    name: "The Fogbringer",
    glyph: "🌫️",
    challenge: "fog",
    tagline: "Only the next few letters are visible",
  },
  {
    id: "berserker",
    name: "The Berserker",
    glyph: "👹",
    challenge: "rage",
    tagline: "Every typo makes it charge. Rages when hurt",
  },
  {
    id: "hydra",
    name: "The Hydra",
    glyph: "🐉",
    challenge: "regen",
    tagline: "Heals and swaps its phrase if you are too slow",
  },
];
