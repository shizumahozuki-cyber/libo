import type { LevelConfig } from "./config";

/** Total XP required to *reach* `level`. Level 1 = 0 XP. */
export function xpRequiredForLevel(level: number, cfg: LevelConfig): number {
  if (level <= 1) return 0;
  const raw = cfg.base * Math.pow(level - 1, cfg.exponent);
  return Math.round(raw / cfg.roundTo) * cfg.roundTo;
}

export function levelForXp(totalXp: number, cfg: LevelConfig): number {
  let level = 1;
  while (level < cfg.maxLevel && totalXp >= xpRequiredForLevel(level + 1, cfg)) level++;
  return level;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number | null;
  xpIntoLevel: number;
  xpToNext: number;
  /** 0..1 */
  ratio: number;
  isMax: boolean;
}

export function levelProgress(totalXp: number, cfg: LevelConfig): LevelProgress {
  const level = levelForXp(totalXp, cfg);
  const currentLevelXp = xpRequiredForLevel(level, cfg);
  const isMax = level >= cfg.maxLevel;
  const nextLevelXp = isMax ? null : xpRequiredForLevel(level + 1, cfg);
  const span = nextLevelXp === null ? 1 : nextLevelXp - currentLevelXp;
  const xpIntoLevel = totalXp - currentLevelXp;
  return {
    level,
    totalXp,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpToNext: nextLevelXp === null ? 0 : nextLevelXp - totalXp,
    ratio: isMax ? 1 : Math.min(1, Math.max(0, xpIntoLevel / span)),
    isMax,
  };
}

/** Explorer title shown on profiles. */
export function explorerTitle(level: number): string {
  if (level >= 50) return "Legendary Roamer";
  if (level >= 30) return "Master Explorer";
  if (level >= 20) return "Seasoned Explorer";
  if (level >= 10) return "Explorer";
  if (level >= 5) return "Wanderer";
  return "Newcomer";
}
