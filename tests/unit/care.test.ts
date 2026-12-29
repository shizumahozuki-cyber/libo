import { describe, expect, it } from "vitest";
import { applyQuestEvent, favouriteOf, feed, heartsNow, MAX_HEARTS, pet, SNACKS, snackFor, trickLearned, tricksKnown, type QuestEvent } from "@/lib/game";
import { CATEGORIES, KINS } from "../../prisma/seed-data/content";

const t0 = new Date("2027-01-20T09:00:00+08:00");
const later = (days: number) => new Date(t0.getTime() + days * 86_400_000);
const kin = { hearts: 3, heartsAt: t0, fed: 0, pettedOn: null };

describe("caring for a Kin", () => {
  it("hearts fade by one a day and stop at zero", () => {
    expect([0, 0.9, 1, 2.5, 3, 40].map((d) => heartsNow(kin, later(d)))).toEqual([3, 3, 2, 1, 0, 0]);
    expect(heartsNow({ hearts: 5, heartsAt: later(1) }, t0)).toBe(5); // a phone clock that runs behind can't take hearts away
  });
  it("a favourite snack counts double, and never past full", () => {
    expect(feed(kin, "buko", "pandesal", t0)).toMatchObject({ hearts: 4, fed: 1 });
    expect(feed(kin, "pandesal", "pandesal", t0)).toMatchObject({ hearts: 5, fed: 1 });
    expect(feed({ ...kin, hearts: 5 }, "pandesal", "pandesal", t0)).toMatchObject({ hearts: MAX_HEARTS, fed: 1 });
    expect(feed(kin, "buko", "pandesal", later(10)).hearts).toBe(1); // napping, then awake again
  });
  it("only the first hello of the day gives a heart", () => {
    const once = pet(kin, "2027-01-20", t0);
    expect(once.hearts).toBe(4);
    expect(pet(once, "2027-01-20", later(0.1))).toEqual(once);
    expect(pet(once, "2027-01-21", later(1)).hearts).toBe(4);
  });
  it("learns tricks from snacks, one at a time", () => {
    expect(tricksKnown(0)).toEqual(["wave"]);
    expect(tricksKnown(12)).toEqual(["wave", "spin", "budots", "mano"]);
    expect([2, 6, 11, 12].map((n) => trickLearned(n, n + 1))).toEqual(["spin", "budots", "mano", null]);
  });
  it("every kind of place gives a snack, and every Kin has a favourite", () => {
    for (const c of CATEGORIES) expect(SNACKS).toContain(snackFor(c.slug));
    expect(new Set(CATEGORIES.map((c) => snackFor(c.slug))).size).toBe(SNACKS.length);
    for (const k of KINS) expect(favouriteOf({ slug: k.key, favouriteSnack: k.snack })).toBe(k.snack);
    expect(SNACKS).toContain(favouriteOf({ slug: "some-owner's-kin" }));
    expect(favouriteOf({ slug: "x", favouriteSnack: "pizza" })).toBe(favouriteOf({ slug: "x" }));
  });
});

describe("season quests", () => {
  const visit = (businessId: string, inSeason: boolean): QuestEvent => ({ kind: "checkin", businessId, category: "coffee", city: "daet", isFirstVisit: false, isHiddenGem: false, collectedKin: false, xp: 50, eventIds: [], inSeason });
  it("count different places that join the season", () => {
    const req = [{ type: "visit_in_season" as const, count: 2 }];
    let s = applyQuestEvent(req, {}, visit("a", true));
    s = applyQuestEvent(req, s.state, visit("a", true));
    expect(s.changed).toBe(false);
    s = applyQuestEvent(req, s.state, visit("b", false));
    expect(s.completed).toBe(false);
    expect(applyQuestEvent(req, s.state, visit("c", true)).completed).toBe(true);
  });
});
