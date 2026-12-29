import { z } from "zod";
import { RARITY_ORDER, type RarityName } from "./kin";

export const badgeCriteriaSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("checkins"), count: z.number().int().positive() }),
  z.object({ type: z.literal("distinct_businesses"), count: z.number().int().positive() }),
  z.object({ type: z.literal("category_visits"), category: z.string(), count: z.number().int().positive() }),
  z.object({ type: z.literal("kins_collected"), count: z.number().int().positive(), minRarity: z.enum(["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY", "LIMITED"]).optional() }),
  z.object({ type: z.literal("kin_cycles"), count: z.number().int().positive() }),
  z.object({ type: z.literal("rewards_redeemed"), count: z.number().int().positive() }),
  z.object({ type: z.literal("hidden_gems"), count: z.number().int().positive() }),
  z.object({ type: z.literal("neighborhoods"), count: z.number().int().positive() }),
  z.object({ type: z.literal("weekend_visits"), count: z.number().int().positive() }),
  z.object({ type: z.literal("quests_completed"), count: z.number().int().positive() }),
]);
export type BadgeCriteria = z.infer<typeof badgeCriteriaSchema>;

export interface ExplorerStats {
  checkins: number;
  distinctBusinesses: number;
  /** distinct businesses visited per category slug */
  categoryVisits: Record<string, number>;
  kinRarities: RarityName[];
  kinCycles: number;
  rewardsRedeemed: number;
  hiddenGems: number;
  neighborhoods: number;
  weekendVisits: number;
  questsCompleted: number;
}

export function badgeProgress(c: BadgeCriteria, s: ExplorerStats): { current: number; target: number } {
  const t = c.count;
  const cur = (() => {
    switch (c.type) {
      case "checkins": return s.checkins;
      case "distinct_businesses": return s.distinctBusinesses;
      case "category_visits": return s.categoryVisits[c.category] ?? 0;
      case "kins_collected": {
        const min = c.minRarity ? RARITY_ORDER[c.minRarity] : 0;
        return s.kinRarities.filter((r) => RARITY_ORDER[r] >= min).length;
      }
      case "kin_cycles": return s.kinCycles;
      case "rewards_redeemed": return s.rewardsRedeemed;
      case "hidden_gems": return s.hiddenGems;
      case "neighborhoods": return s.neighborhoods;
      case "weekend_visits": return s.weekendVisits;
      case "quests_completed": return s.questsCompleted;
    }
  })();
  return { current: Math.min(cur, t), target: t };
}

export const isBadgeEarned = (c: BadgeCriteria, s: ExplorerStats) => {
  const p = badgeProgress(c, s);
  return p.current >= p.target;
};
