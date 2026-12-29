import { z } from "zod";
import { DEFAULT_GAME_CONFIG, type KinConfig } from "./config";

export const RARITIES = ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "LIMITED"] as const;
export type RarityName = (typeof RARITIES)[number];

export const RARITY_ORDER: Record<RarityName, number> = {
  COMMON: 0,
  UNCOMMON: 1,
  RARE: 2,
  EPIC: 3,
  LEGENDARY: 4,
  LIMITED: 5,
};

// ─── Abilities ──────────────────────────────────────────────────────────────
// Abilities are passive, bounded bonuses. Each has its own per-check-in cap and
// all abilities share a daily cap (KinConfig.abilityDailyCap) enforced server-side.

export const kinAbilitySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("category_xp_bonus"),
    name: z.string(),
    description: z.string(),
    categories: z.array(z.string()).min(1),
    percent: z.number().min(0).max(50),
    maxPerCheckin: z.number().int().min(0).max(100),
  }),
  z.object({
    type: z.literal("discovery_bonus"),
    name: z.string(),
    description: z.string(),
    percent: z.number().min(0).max(50),
    maxPerCheckin: z.number().int().min(0).max(100),
  }),
  z.object({
    type: z.literal("return_bonus"),
    name: z.string(),
    description: z.string(),
    percent: z.number().min(0).max(50),
    maxPerCheckin: z.number().int().min(0).max(100),
  }),
  z.object({
    type: z.literal("collector_bonus"),
    name: z.string(),
    description: z.string(),
    /** flat XP when a check-in collects a brand-new Kin */
    flatXp: z.number().int().min(0).max(100),
  }),
  z.object({
    type: z.literal("group_bonus"),
    name: z.string(),
    description: z.string(),
    percent: z.number().min(0).max(50),
    /** TODO: activates when group check-ins ship (Phase 7). Until then it yields 0. */
    requiresFeature: z.literal("group_checkins"),
  }),
]);
export type KinAbility = z.infer<typeof kinAbilitySchema>;

export interface AbilityContext {
  baseXp: number;
  categorySlug: string;
  isFirstVisit: boolean;
  collectedNewKin: boolean;
  stage: number;
  /** ability XP already granted today (local day) */
  abilityXpToday: number;
}

export function computeAbilityBonus(ability: KinAbility, ctx: AbilityContext, cfg: KinConfig): number {
  const mult = cfg.stageAbilityMultipliers[Math.min(ctx.stage, cfg.stageAbilityMultipliers.length) - 1] ?? 1;
  let raw = 0;
  switch (ability.type) {
    case "category_xp_bonus":
      if (ability.categories.includes(ctx.categorySlug))
        raw = Math.min(ability.maxPerCheckin, ((ctx.baseXp * ability.percent) / 100) * mult);
      break;
    case "discovery_bonus":
      if (ctx.isFirstVisit) raw = Math.min(ability.maxPerCheckin, ((ctx.baseXp * ability.percent) / 100) * mult);
      break;
    case "return_bonus":
      if (!ctx.isFirstVisit) raw = Math.min(ability.maxPerCheckin, ((ctx.baseXp * ability.percent) / 100) * mult);
      break;
    case "collector_bonus":
      if (ctx.collectedNewKin) raw = ability.flatXp * mult;
      break;
    case "group_bonus":
      raw = 0;
      break;
  }
  const remaining = Math.max(0, cfg.abilityDailyCap - ctx.abilityXpToday);
  return Math.max(0, Math.min(Math.floor(raw), remaining));
}

// ─── Levels & evolution ────────────────────────────────────────────────────

export function kinXpRequiredForLevel(level: number, cfg: KinConfig): number {
  if (level <= 1) return 0;
  return Math.round(cfg.levelBase * Math.pow(level - 1, cfg.levelExponent));
}

export function kinLevelForXp(xp: number, maxLevel: number, cfg: KinConfig): number {
  let level = 1;
  while (level < maxLevel && xp >= kinXpRequiredForLevel(level + 1, cfg)) level++;
  return level;
}

export interface EvolutionStageDef {
  stage: number;
  minLevel: number;
  name: string;
}

/** How many visits it takes to raise a new Kin to `level`, before any bonuses. */
export function visitsToKinLevel(level: number, cfg: KinConfig = DEFAULT_GAME_CONFIG.kin): number {
  const need = kinXpRequiredForLevel(level, cfg) - cfg.xpFirstVisit;
  return need <= 0 ? 1 : 1 + Math.ceil(need / cfg.xpPerVisit);
}

export function stageForLevel(level: number, stages: EvolutionStageDef[]): EvolutionStageDef {
  const sorted = [...stages].sort((a, b) => a.minLevel - b.minLevel);
  let current = sorted[0];
  if (!current) throw new Error("Kin species has no evolution stages");
  for (const s of sorted) if (level >= s.minLevel) current = s;
  return current;
}

export interface KinProgressResult {
  xpBefore: number;
  xpAfter: number;
  levelBefore: number;
  levelAfter: number;
  stageBefore: number;
  stageAfter: number;
  leveledUp: boolean;
  evolved: boolean;
  reachedMax: boolean;
  /** XP actually applied (0 if already maxed) */
  applied: number;
}

/** Apply Kin XP. A maxed Kin does not accumulate further XP until it is reset via its reward. */
export function applyKinXp(
  state: { xp: number; level: number; stage: number },
  gained: number,
  maxLevel: number,
  stages: EvolutionStageDef[],
  cfg: KinConfig,
): KinProgressResult {
  const cap = kinXpRequiredForLevel(maxLevel, cfg);
  const alreadyMax = state.level >= maxLevel;
  const xpAfter = alreadyMax ? state.xp : Math.min(cap, state.xp + Math.max(0, gained));
  const levelAfter = kinLevelForXp(xpAfter, maxLevel, cfg);
  const stageAfter = stageForLevel(levelAfter, stages).stage;
  return {
    xpBefore: state.xp,
    xpAfter,
    levelBefore: state.level,
    levelAfter,
    stageBefore: state.stage,
    stageAfter,
    leveledUp: levelAfter > state.level,
    evolved: stageAfter > state.stage,
    reachedMax: !alreadyMax && levelAfter >= maxLevel,
    applied: xpAfter - state.xp,
  };
}

export function kinLevelProgress(xp: number, level: number, maxLevel: number, cfg: KinConfig) {
  const cur = kinXpRequiredForLevel(level, cfg);
  if (level >= maxLevel) return { ratio: 1, xpIntoLevel: xp - cur, xpToNext: 0, isMax: true };
  const next = kinXpRequiredForLevel(level + 1, cfg);
  return { ratio: (xp - cur) / (next - cur), xpIntoLevel: xp - cur, xpToNext: next - xp, isMax: false };
}

/** Limited Kins are only obtainable inside their availability window. */
export function isSpeciesObtainable(
  s: { isActive: boolean; availableFrom: Date | null; availableTo: Date | null },
  now: Date,
): boolean {
  if (!s.isActive) return false;
  if (s.availableFrom && now < s.availableFrom) return false;
  if (s.availableTo && now > s.availableTo) return false;
  return true;
}
