import { z } from "zod";
import { visitsToKinLevel } from "./kin";

/** Reward requirements. `all` composes several. Evaluated server-side only. */
export type RewardRequirement =
  | { type: "none" }
  | { type: "kin_level"; level: number }
  | { type: "visits"; count: number }
  | { type: "user_level"; level: number }
  | { type: "quest_complete"; questId: string }
  | { type: "badge"; badgeSlug: string }
  | { type: "all"; of: RewardRequirement[] };

export const rewardRequirementSchema: z.ZodType<RewardRequirement> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("none") }),
    z.object({ type: z.literal("kin_level"), level: z.number().int().min(1).max(100) }),
    z.object({ type: z.literal("visits"), count: z.number().int().min(1).max(1000) }),
    z.object({ type: z.literal("user_level"), level: z.number().int().min(1).max(500) }),
    z.object({ type: z.literal("quest_complete"), questId: z.string() }),
    z.object({ type: z.literal("badge"), badgeSlug: z.string() }),
    z.object({ type: z.literal("all"), of: z.array(rewardRequirementSchema).min(1).max(5) }),
  ]),
);

export interface EligibilityContext {
  now: Date;
  /** the user's Kin of this reward's species, if any */
  kinLevel: number | null;
  /** XP-earning check-ins at the reward's business (current Kin cycle for kin rewards) */
  visits: number;
  userLevel: number;
  completedQuestIds: string[];
  badgeSlugs: string[];
}

export interface RewardWindow {
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
  inventory: number | null;
  redeemedCount: number;
}

export function isRewardAvailable(r: RewardWindow, now: Date): boolean {
  if (!r.isActive) return false;
  if (r.startsAt && now < r.startsAt) return false;
  if (r.expiresAt && now > r.expiresAt) return false;
  if (r.inventory !== null && r.redeemedCount >= r.inventory) return false;
  return true;
}

export function meetsRequirement(req: RewardRequirement, ctx: EligibilityContext): boolean {
  switch (req.type) {
    case "none": return true;
    case "kin_level": return ctx.kinLevel !== null && ctx.kinLevel >= req.level;
    case "visits": return ctx.visits >= req.count;
    case "user_level": return ctx.userLevel >= req.level;
    case "quest_complete": return ctx.completedQuestIds.includes(req.questId);
    case "badge": return ctx.badgeSlugs.includes(req.badgeSlug);
    case "all": return req.of.every((r) => meetsRequirement(r, ctx));
  }
}

/** Human-readable requirement + progress for the UI. Values come from the server. */
export function requirementProgress(req: RewardRequirement, ctx: EligibilityContext): { label: string; current: number; target: number }[] {
  switch (req.type) {
    case "none": return [];
    case "kin_level": return [{ label: "Kin level", current: Math.min(ctx.kinLevel ?? 0, req.level), target: req.level }];
    case "visits": return [{ label: "Visits", current: Math.min(ctx.visits, req.count), target: req.count }];
    case "user_level": return [{ label: "Your level", current: Math.min(ctx.userLevel, req.level), target: req.level }];
    case "quest_complete": return [{ label: "Quest", current: ctx.completedQuestIds.includes(req.questId) ? 1 : 0, target: 1 }];
    case "badge": return [{ label: "Badge", current: ctx.badgeSlugs.includes(req.badgeSlug) ? 1 : 0, target: 1 }];
    case "all": return req.of.flatMap((r) => requirementProgress(r, ctx));
  }
}

export function describeRequirementShort(req: RewardRequirement): string {
  switch (req.type) {
    case "none": return "For everyone";
    case "kin_level": return `When its Kin is level ${req.level}, after about ${visitsToKinLevel(req.level)} visits`;
    case "visits": return req.count === 1 ? "On your first visit" : `After ${req.count} visits`;
    case "user_level": return `When you're level ${req.level}`;
    case "quest_complete": return "After a quest";
    case "badge": return "With a badge";
    case "all": return req.of.map(describeRequirementShort).join(", ");
  }
}
