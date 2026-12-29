import { describe, expect, it } from "vitest";
import { localDay, onNextWeekday, slide } from "../../prototype/src/mock/time";

describe("demo dates", () => {
  it("slides moments and dates by whole days, at any depth", () => {
    const world = { streak: { lastDate: "2026-12-28" }, visits: [{ createdAt: "2026-12-28T12:10:00.000Z", xp: 75 }], name: "Jade", readAt: null };
    expect(slide(world, 30)).toEqual({ streak: { lastDate: "2027-01-27" }, visits: [{ createdAt: "2027-01-27T12:10:00.000Z", xp: 75 }], name: "Jade", readAt: null });
  });
  it("never moves a Kin's real season", () => {
    const kin = { availableFrom: "2026-11-30T16:00:00.000Z", availableTo: "2027-01-06T15:59:59.000Z", obtainedAt: "2026-12-01T00:00:00.000Z" };
    expect(slide(kin, 10)).toEqual({ ...kin, obtainedAt: "2026-12-11T00:00:00.000Z" });
  });
  it("counts days in Philippine time", () => {
    expect(localDay(Date.parse("2026-12-29T15:59:00Z"))).toBe(localDay(Date.parse("2026-12-28T16:00:00Z")));
    expect(localDay(Date.parse("2026-12-29T16:00:00Z"))).toBe(localDay(Date.parse("2026-12-29T15:59:00Z")) + 1);
  });
  it("keeps the Saturday market on a Saturday, whatever day the demo is opened", () => {
    const market = { startsAt: "2027-01-01T21:00:00.000Z", endsAt: "2027-01-02T05:00:00.000Z" }; // Sat 2 Jan, 5 AM–1 PM in Daet
    for (let d = 0; d < 14; d++) {
      const now = Date.parse("2027-01-20T03:00:00Z") + d * 86_400_000;
      const e = onNextWeekday(market, 6, now);
      const local = new Date(Date.parse(e.startsAt) + 8 * 3_600_000);
      expect(local.getUTCDay()).toBe(6);
      expect(local.getUTCHours()).toBe(5);
      const ahead = localDay(Date.parse(e.startsAt)) - localDay(now);
      expect(ahead).toBeGreaterThanOrEqual(0);
      expect(ahead).toBeLessThan(7);
      expect(Date.parse(e.endsAt) - Date.parse(e.startsAt)).toBe(8 * 3_600_000);
    }
  });
});
