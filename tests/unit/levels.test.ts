import { describe, expect, it } from "vitest";
import { DEFAULT_GAME_CONFIG, levelForXp, levelProgress, xpRequiredForLevel } from "@/lib/game";

const cfg = DEFAULT_GAME_CONFIG.levels;

describe("level progression", () => {
  it("matches the documented curve closely", () => {
    expect(xpRequiredForLevel(1, cfg)).toBe(0);
    expect(xpRequiredForLevel(2, cfg)).toBe(500);
    expect(xpRequiredForLevel(3, cfg)).toBe(1250);
    expect(xpRequiredForLevel(4, cfg)).toBe(2100);
    expect(xpRequiredForLevel(5, cfg)).toBe(3050);
  });

  it("is strictly increasing", () => {
    for (let l = 2; l < cfg.maxLevel; l++) expect(xpRequiredForLevel(l + 1, cfg)).toBeGreaterThan(xpRequiredForLevel(l, cfg));
  });

  it("resolves level from XP at boundaries", () => {
    expect(levelForXp(0, cfg)).toBe(1);
    expect(levelForXp(499, cfg)).toBe(1);
    expect(levelForXp(500, cfg)).toBe(2);
    expect(levelForXp(1249, cfg)).toBe(2);
    expect(levelForXp(1250, cfg)).toBe(3);
  });

  it("caps at maxLevel", () => {
    expect(levelForXp(10_000_000, cfg)).toBe(cfg.maxLevel);
    const p = levelProgress(10_000_000, cfg);
    expect(p.isMax).toBe(true);
    expect(p.ratio).toBe(1);
  });

  it("reports progress within a level", () => {
    const p = levelProgress(750, cfg);
    expect(p.level).toBe(2);
    expect(p.xpIntoLevel).toBe(250);
    expect(p.xpToNext).toBe(500);
    expect(p.ratio).toBeCloseTo(250 / 750);
  });
});
