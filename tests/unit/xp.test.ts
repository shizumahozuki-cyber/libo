import { describe, expect, it } from "vitest";
import { computeCheckinXp, DEFAULT_GAME_CONFIG, sumXp } from "@/lib/game";

const cfg = DEFAULT_GAME_CONFIG.xp;
const base = { businessName: "Moonlight Café", categoryName: "Coffee", isFirstVisit: false, isNewCategory: false, isFirstCheckinToday: false, streakReached: null };

describe("XP calculation", () => {
  it("awards first-visit XP", () => {
    const a = computeCheckinXp({ ...base, isFirstVisit: true }, cfg);
    expect(a).toEqual([expect.objectContaining({ source: "CHECKIN_FIRST_VISIT", amount: 100 })]);
  });

  it("awards return-visit XP", () => {
    expect(sumXp(computeCheckinXp(base, cfg))).toBe(50);
  });

  it("stacks new category, daily and streak bonuses", () => {
    const a = computeCheckinXp({ ...base, isFirstVisit: true, isNewCategory: true, isFirstCheckinToday: true, streakReached: 3 }, cfg);
    expect(a.map((x) => x.source)).toEqual(["CHECKIN_FIRST_VISIT", "NEW_CATEGORY", "DAILY_EXPLORATION", "STREAK_BONUS"]);
    expect(sumXp(a)).toBe(100 + 75 + 25 + 50);
  });

  it("gives no streak bonus on non-milestone days", () => {
    expect(computeCheckinXp({ ...base, streakReached: 4 }, cfg).some((a) => a.source === "STREAK_BONUS")).toBe(false);
  });

  it("applies global and campaign multipliers", () => {
    const a = computeCheckinXp({ ...base, isFirstVisit: true, campaignMultiplier: 2 }, { ...cfg, globalMultiplier: 1.5 });
    expect(sumXp(a)).toBe(300);
  });
});
