import { describe, expect, it } from "vitest";
import { buildWeekReport, rewardMath, type ReportInput } from "@/lib/report";
import { readScan } from "@/lib/scan";

const TZ = "Asia/Manila";
/** Philippine wall-clock time in January 2027. 18 January 2027 is a Monday. */
const ph = (day: number, hour = 12, minute = 0) => new Date(Date.UTC(2027, 0, day, hour - 8, minute));
const base = (o: Partial<ReportInput>): ReportInput => ({ now: ph(25, 9), timeZone: TZ, weeksAgo: 1, visits: [], firstVisit: new Map(), refused: [], rewardsUsed: [], seen: { map: 0, opened: 0 }, openDays: [], ...o });

describe("weekly report", () => {
  it("runs Monday to Sunday in Philippine time", () => {
    const r = buildWeekReport(base({}));
    expect([r.from, r.to, r.complete]).toEqual(["2027-01-18", "2027-01-24", true]);
    expect(r.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
  });

  it("puts a 7 AM coffee on the right day (it is still yesterday in UTC)", () => {
    const r = buildWeekReport(base({ visits: [{ userId: "a", at: ph(20, 7) }, { userId: "b", at: ph(18, 0, 5) }, { userId: "c", at: ph(17, 23, 55) }] }));
    expect(r.days.map((d) => d.visits)).toEqual([1, 0, 1, 0, 0, 0, 0]);
    expect(r.visits).toBe(2);
    expect(r.visitsBefore).toBe(1);
  });

  it("tells new faces from people who came back", () => {
    const firstVisit = new Map([["new", ph(19)], ["old", ph(2)], ["keen", ph(18)]]);
    const visits = [{ userId: "new", at: ph(19) }, { userId: "old", at: ph(20) }, { userId: "keen", at: ph(18) }, { userId: "keen", at: ph(22) }];
    const r = buildWeekReport(base({ visits, firstVisit }));
    expect({ people: r.people, newFaces: r.newFaces, cameBack: r.cameBack }).toEqual({ people: 3, newFaces: 2, cameBack: 2 });
  });

  it("compares a week that is still running with the same days last week", () => {
    const visits = [{ userId: "a", at: ph(25, 8) }, { userId: "a", at: ph(18, 8) }, { userId: "a", at: ph(18, 20) }, { userId: "a", at: ph(23) }];
    const r = buildWeekReport(base({ weeksAgo: 0, visits }));
    expect(r.complete).toBe(false);
    expect([r.visits, r.visitsBefore]).toEqual([1, 1]);
  });

  it("adds up what rewards cost, or says it doesn't know", () => {
    const used = [{ title: "Free drink", costCents: 5500, at: ph(19) }, { title: "Free drink", costCents: 5500, at: ph(21) }, { title: "10% off", costCents: 1200, at: ph(22) }];
    expect(buildWeekReport(base({ rewardsUsed: used })).rewardCostCents).toBe(12_200);
    expect(buildWeekReport(base({ rewardsUsed: used })).rewards[0]).toEqual({ title: "Free drink", count: 2, costCents: 5500 });
    expect(buildWeekReport(base({ rewardsUsed: [...used, { title: "Tart", costCents: null, at: ph(23) }] })).rewardCostCents).toBeNull();
  });

  it("explains refused check-ins in owner's words", () => {
    const refused = [{ reason: "TOO_FAR", at: ph(19) }, { reason: "IMPOSSIBLE_TRAVEL", at: ph(19) }, { reason: "INVALID_CODE", at: ph(20) }, { reason: "TOO_FAR", at: ph(4) }];
    expect(buildWeekReport(base({ refused })).refused).toEqual([{ kind: "far", count: 2 }, { kind: "code", count: 1 }]);
  });

  it("suggests one thing: the quiet day, but never a day the shop is closed", () => {
    const busy = (days: number[]) => days.flatMap((d) => Array.from({ length: 5 }, (_, n) => ({ userId: `u${n}`, at: ph(d, 10 + n) })));
    const firstVisit = new Map(Array.from({ length: 5 }, (_, n) => [`u${n}`, ph(2)]));
    expect(buildWeekReport(base({ visits: busy([18, 19, 21, 22, 23, 24]), firstVisit })).idea).toEqual({ id: "quiet-day", day: 3 });
    expect(buildWeekReport(base({ visits: busy([18, 19, 21, 22, 23, 24]), firstVisit, openDays: [0, 1, 2, 4, 5, 6] })).idea.id).not.toBe("quiet-day");
    expect(buildWeekReport(base({})).idea.id).toBe("first-steps");
  });
});

describe("what a reward costs", () => {
  it("shows the share of what customers spent", () => {
    const m = rewardMath({ visits: 11, spendCents: 15_000, costCents: 5500 });
    expect(m.earnedCents).toBe(165_000);
    expect(m.share).toBeCloseTo(0.0333, 3);
    expect(rewardMath({ visits: 11, spendCents: 0, costCents: 5500 }).share).toBe(0);
  });
});

describe("reading codes", () => {
  it("knows every kind of LIBO code", () => {
    expect(readScan("libo://redeem/AbC-123_xyz")).toEqual({ kind: "redeem", token: "AbC-123_xyz" });
    expect(readScan("libo://checkin/moonlight-cafe?c=k7m2qx")).toEqual({ kind: "checkin", slug: "moonlight-cafe", code: "K7M2QX" });
    expect(readScan("https://libo.example/c/moonlight-cafe")).toEqual({ kind: "place", slug: "moonlight-cafe" });
    expect(readScan(" k7m2qx ")).toEqual({ kind: "code", code: "K7M2QX" });
  });
  it("shrugs at anything else", () => {
    for (const s of ["", "hello", "https://example.com/menu.pdf", "libo://redeem/", "javascript:alert(1)", "WIFI:S:Cafe;T:WPA;P:secret;;"]) expect(readScan(s), s).toEqual({ kind: "unknown" });
  });
});
