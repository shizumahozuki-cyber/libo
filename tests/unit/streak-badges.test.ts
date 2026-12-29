import { describe, expect, it } from "vitest";
import { advanceStreak, badgeCriteriaSchema, badgeProgress, displayStreak, isBadgeEarned, isOpenAt, type ExplorerStats } from "@/lib/game";

describe("streaks", () => {
  it("starts, continues and tolerates one missed day", () => {
    let s = advanceStreak({ current: 0, longest: 0, lastDate: null }, "2026-11-01", 1);
    expect(s.current).toBe(1);
    s = advanceStreak(s, "2026-11-02", 1);
    expect(s.current).toBe(2);
    s = advanceStreak(s, "2026-11-02", 1);
    expect(s.advanced).toBe(false);
    s = advanceStreak(s, "2026-11-04", 1); // missed the 3rd
    expect(s.current).toBe(3);
    s = advanceStreak(s, "2026-11-08", 1);
    expect(s.current).toBe(1);
    expect(s.broken).toBe(true);
    expect(s.longest).toBe(3);
  });

  it("displays 0 once lapsed", () => {
    expect(displayStreak({ current: 5, longest: 5, lastDate: "2026-11-01" }, "2026-11-10", 1)).toBe(0);
    expect(displayStreak({ current: 5, longest: 5, lastDate: "2026-11-01" }, "2026-11-02", 1)).toBe(5);
  });
});

describe("badges", () => {
  const stats: ExplorerStats = { checkins: 1, distinctBusinesses: 1, categoryVisits: { coffee: 3 }, kinRarities: ["COMMON", "RARE"], kinCycles: 0, rewardsRedeemed: 0, hiddenGems: 0, neighborhoods: 1, weekendVisits: 0, questsCompleted: 0 };
  it("evaluates criteria", () => {
    expect(isBadgeEarned(badgeCriteriaSchema.parse({ type: "checkins", count: 1 }), stats)).toBe(true);
    expect(isBadgeEarned(badgeCriteriaSchema.parse({ type: "category_visits", category: "coffee", count: 5 }), stats)).toBe(false);
    expect(badgeProgress(badgeCriteriaSchema.parse({ type: "kins_collected", count: 2, minRarity: "RARE" }), stats)).toEqual({ current: 1, target: 2 });
  });
});

describe("opening hours", () => {
  const hours = [{ dayOfWeek: 6, openMin: 7 * 60, closeMin: 26 * 60 }]; // Sat 7AM – Sun 2AM
  it("handles normal and past-midnight hours in Manila", () => {
    expect(isOpenAt(hours, new Date("2026-11-28T02:00:00Z"), "Asia/Manila")).toBe(true); // Sat 10AM
    expect(isOpenAt(hours, new Date("2026-11-28T17:30:00Z"), "Asia/Manila")).toBe(true); // Sun 1:30AM
    expect(isOpenAt(hours, new Date("2026-11-28T19:00:00Z"), "Asia/Manila")).toBe(false); // Sun 3AM
  });
});
