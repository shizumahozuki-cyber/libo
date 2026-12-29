import { describe, expect, it } from "vitest";
import { isRewardAvailable, meetsRequirement, rewardRequirementSchema, requirementProgress, type EligibilityContext } from "@/lib/game";

const ctx: EligibilityContext = { now: new Date("2026-11-28"), kinLevel: 9, visits: 4, userLevel: 3, completedQuestIds: ["q1"], badgeSlugs: [] };

describe("reward eligibility", () => {
  it("checks Kin level", () => {
    const req = rewardRequirementSchema.parse({ type: "kin_level", level: 10 });
    expect(meetsRequirement(req, ctx)).toBe(false);
    expect(meetsRequirement(req, { ...ctx, kinLevel: 10 })).toBe(true);
    expect(meetsRequirement(req, { ...ctx, kinLevel: null })).toBe(false);
  });

  it("composes requirements with all", () => {
    const req = rewardRequirementSchema.parse({ type: "all", of: [{ type: "visits", count: 3 }, { type: "quest_complete", questId: "q1" }] });
    expect(meetsRequirement(req, ctx)).toBe(true);
    expect(requirementProgress(req, ctx)).toHaveLength(2);
  });

  it("rejects malformed requirements", () => {
    expect(() => rewardRequirementSchema.parse({ type: "kin_level", level: -1 })).toThrow();
    expect(() => rewardRequirementSchema.parse({ type: "free_money" })).toThrow();
  });

  it("respects inventory and windows", () => {
    const now = new Date("2026-11-28");
    const base = { isActive: true, startsAt: null, expiresAt: null, inventory: 100, redeemedCount: 0 };
    expect(isRewardAvailable(base, now)).toBe(true);
    expect(isRewardAvailable({ ...base, redeemedCount: 100 }, now)).toBe(false);
    expect(isRewardAvailable({ ...base, expiresAt: new Date("2026-11-01") }, now)).toBe(false);
    expect(isRewardAvailable({ ...base, isActive: false }, now)).toBe(false);
  });
});
