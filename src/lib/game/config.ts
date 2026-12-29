import { z } from "zod";

/**
 * Game configuration. Defaults live here; admins can override any key via the
 * GameConfig table (see server/services/config.service.ts). UI never hard-codes these.
 */

export const xpConfigSchema = z.object({
  firstVisit: z.number().int().min(0),
  returnVisit: z.number().int().min(0),
  newCategory: z.number().int().min(0),
  dailyExploration: z.number().int().min(0),
  questDefault: z.number().int().min(0),
  /** streak length (days) → bonus XP awarded on the day the streak reaches it */
  streakBonuses: z.record(z.string(), z.number().int().min(0)),
  /** global XP multiplier for campaigns; 1 = none */
  globalMultiplier: z.number().min(0).max(5),
});

export const levelConfigSchema = z.object({
  /** XP required for level 2 */
  base: z.number().int().positive(),
  /** curve steepness: xp(n) = base * (n-1)^exponent */
  exponent: z.number().min(1).max(3),
  roundTo: z.number().int().positive(),
  maxLevel: z.number().int().min(2).max(500),
});

export const kinConfigSchema = z.object({
  xpFirstVisit: z.number().int().min(0),
  xpPerVisit: z.number().int().min(0),
  /** Kin XP required to reach level 2; xp(n) = levelBase * (n-1)^levelExponent */
  levelBase: z.number().int().positive(),
  levelExponent: z.number().min(1).max(3),
  /** Max total XP all Kin abilities may add per user per local day */
  abilityDailyCap: z.number().int().min(0),
  /** Ability strength multiplier per evolution stage (index 0 = stage 1) */
  stageAbilityMultipliers: z.array(z.number().min(0).max(3)).min(1),
});

export const checkinConfigSchema = z.object({
  cooldownMinutes: z.number().int().min(0),
  maxRewardedPerBusinessPerDay: z.number().int().min(0),
  /** GPS fixes worse than this are rejected */
  maxAccuracyM: z.number().positive(),
  /** At most this much of the reported accuracy is added to the geofence radius */
  accuracyAllowanceCapM: z.number().min(0),
  maxTravelSpeedKmh: z.number().positive(),
  /** Offline check-ins captured more than this long ago are rejected */
  maxClientClockSkewMinutes: z.number().int().min(0),
  qrWindowSeconds: z.number().int().min(15),
  rateLimitPerMinute: z.number().int().positive(),
  /** businesses with fewer verified check-ins than this count as hidden gems */
  hiddenGemThreshold: z.number().int().min(1),
});

export const streakConfigSchema = z.object({
  /** missed days tolerated without breaking the streak */
  graceDays: z.number().int().min(0).max(3),
  timezone: z.string(),
});

/** Small thank-yous for playing together and for looking after a Kin. */
export const playConfigSchema = z.object({
  /** XP for each friend when they check in at the same place */
  togetherXp: z.number().int().min(0).max(500),
  /** how close together in time those check-ins must be */
  togetherWindowMinutes: z.number().int().min(5).max(240),
  /** XP on a visit while the buddy has all its hearts, once a day */
  happyBuddyXp: z.number().int().min(0).max(100),
});

export const gameConfigSchema = z.object({
  xp: xpConfigSchema,
  levels: levelConfigSchema,
  kin: kinConfigSchema,
  checkin: checkinConfigSchema,
  streak: streakConfigSchema,
  play: playConfigSchema,
});

export type XPConfig = z.infer<typeof xpConfigSchema>;
export type LevelConfig = z.infer<typeof levelConfigSchema>;
export type KinConfig = z.infer<typeof kinConfigSchema>;
export type CheckinConfig = z.infer<typeof checkinConfigSchema>;
export type StreakConfig = z.infer<typeof streakConfigSchema>;
export type PlayConfig = z.infer<typeof playConfigSchema>;
export type GameConfig = z.infer<typeof gameConfigSchema>;
export type GameConfigKey = keyof GameConfig;

export const DEFAULT_GAME_CONFIG: GameConfig = {
  xp: {
    firstVisit: 100,
    returnVisit: 50,
    newCategory: 75,
    dailyExploration: 25,
    questDefault: 250,
    streakBonuses: { "3": 50, "7": 150, "14": 300, "30": 750 },
    globalMultiplier: 1,
  },
  levels: { base: 500, exponent: 1.3, roundTo: 50, maxLevel: 100 },
  kin: {
    xpFirstVisit: 150,
    xpPerVisit: 120,
    levelBase: 100,
    levelExponent: 1.15,
    abilityDailyCap: 100,
    stageAbilityMultipliers: [1, 1.25, 1.5, 2],
  },
  checkin: {
    cooldownMinutes: 240,
    maxRewardedPerBusinessPerDay: 1,
    maxAccuracyM: 150,
    accuracyAllowanceCapM: 40,
    maxTravelSpeedKmh: 200,
    maxClientClockSkewMinutes: 15,
    qrWindowSeconds: 60,
    rateLimitPerMinute: 6,
    hiddenGemThreshold: 25,
  },
  streak: { graceDays: 1, timezone: "Asia/Manila" },
  play: { togetherXp: 40, togetherWindowMinutes: 60, happyBuddyXp: 10 },
};
