import { describe, expect, it } from "vitest";
import { applyKinXp, computeAbilityBonus, DEFAULT_GAME_CONFIG, isSpeciesObtainable, kinAbilitySchema, kinLevelForXp, kinXpRequiredForLevel, stageForLevel, visitsToKinLevel } from "@/lib/game";

const cfg = DEFAULT_GAME_CONFIG.kin;
const stages = [
  { stage: 1, minLevel: 1, name: "Beanie Brew" },
  { stage: 2, minLevel: 5, name: "Café Supremo" },
  { stage: 3, minLevel: 10, name: "Barista King" },
];

describe("Kin levels", () => {
  it("level 1 needs no XP and the curve increases", () => {
    expect(kinXpRequiredForLevel(1, cfg)).toBe(0);
    expect(kinXpRequiredForLevel(2, cfg)).toBe(100);
    expect(kinXpRequiredForLevel(10, cfg)).toBeGreaterThan(kinXpRequiredForLevel(9, cfg));
  });

  it("respects max level", () => {
    expect(kinLevelForXp(1e9, 10, cfg)).toBe(10);
  });
});

describe("Kin evolution", () => {
  it("resolves stage by level", () => {
    expect(stageForLevel(1, stages).name).toBe("Beanie Brew");
    expect(stageForLevel(4, stages).stage).toBe(1);
    expect(stageForLevel(5, stages).name).toBe("Café Supremo");
    expect(stageForLevel(10, stages).name).toBe("Barista King");
  });

  it("evolves when crossing a stage threshold", () => {
    const xp4 = kinXpRequiredForLevel(4, cfg);
    const r = applyKinXp({ xp: xp4, level: 4, stage: 1 }, kinXpRequiredForLevel(5, cfg) - xp4, 10, stages, cfg);
    expect(r.levelAfter).toBe(5);
    expect(r.leveledUp).toBe(true);
    expect(r.evolved).toBe(true);
    expect(r.stageAfter).toBe(2);
  });

  it("reaches max exactly once and stops accumulating", () => {
    const xp9 = kinXpRequiredForLevel(9, cfg);
    const r = applyKinXp({ xp: xp9, level: 9, stage: 2 }, 10_000, 10, stages, cfg);
    expect(r.reachedMax).toBe(true);
    expect(r.xpAfter).toBe(kinXpRequiredForLevel(10, cfg));
    const again = applyKinXp({ xp: r.xpAfter, level: 10, stage: 3 }, 500, 10, stages, cfg);
    expect(again.reachedMax).toBe(false);
    expect(again.applied).toBe(0);
  });
});

describe("Kin abilities", () => {
  const brewBoost = kinAbilitySchema.parse({ type: "category_xp_bonus", name: "Brew Boost", description: "", categories: ["coffee"], percent: 20, maxPerCheckin: 30 });
  const ctx = { baseXp: 100, categorySlug: "coffee", isFirstVisit: true, collectedNewKin: false, stage: 1, abilityXpToday: 0 };

  it("applies to matching categories only", () => {
    expect(computeAbilityBonus(brewBoost, ctx, cfg)).toBe(20);
    expect(computeAbilityBonus(brewBoost, { ...ctx, categorySlug: "food" }, cfg)).toBe(0);
  });

  it("scales with stage but respects per-check-in cap", () => {
    expect(computeAbilityBonus(brewBoost, { ...ctx, stage: 3 }, cfg)).toBe(30);
  });

  it("never exceeds the shared daily cap", () => {
    expect(computeAbilityBonus(brewBoost, { ...ctx, abilityXpToday: cfg.abilityDailyCap - 5 }, cfg)).toBe(5);
    expect(computeAbilityBonus(brewBoost, { ...ctx, abilityXpToday: cfg.abilityDailyCap }, cfg)).toBe(0);
  });

  it("group bonus is inert until group check-ins exist", () => {
    const g = kinAbilitySchema.parse({ type: "group_bonus", name: "Social Butterfly", description: "", percent: 20, requiresFeature: "group_checkins" });
    expect(computeAbilityBonus(g, ctx, cfg)).toBe(0);
  });

  it("rejects unbalanced ability configs", () => {
    expect(() => kinAbilitySchema.parse({ type: "category_xp_bonus", name: "x", description: "", categories: ["coffee"], percent: 500, maxPerCheckin: 30 })).toThrow();
  });

  it("limited Kins respect their window", () => {
    const now = new Date("2026-11-28T00:00:00Z");
    expect(isSpeciesObtainable({ isActive: true, availableFrom: new Date("2026-12-01"), availableTo: null }, now)).toBe(false);
    expect(isSpeciesObtainable({ isActive: true, availableFrom: null, availableTo: new Date("2026-12-31") }, now)).toBe(true);
  });
});

describe("visitsToKinLevel", () => {
  it("counts visits the way owners think about rewards", () => {
    expect([1, 2, 5, 10, 20].map((l) => visitsToKinLevel(l))).toEqual([1, 1, 4, 11, 25]);
  });
  it("agrees with levelling up one visit at a time", () => {
    const cfg = DEFAULT_GAME_CONFIG.kin;
    for (let level = 2; level <= 10; level++) {
      const visits = visitsToKinLevel(level);
      const xpAfter = (n: number) => cfg.xpFirstVisit + (n - 1) * cfg.xpPerVisit;
      expect(kinLevelForXp(xpAfter(visits), 10, cfg)).toBeGreaterThanOrEqual(level);
      if (visits > 1) expect(kinLevelForXp(xpAfter(visits - 1), 10, cfg)).toBeLessThan(level);
    }
  });
});
