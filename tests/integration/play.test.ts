import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { careForKin, getPantry } from "@/server/services/care.service";
import { performCheckin } from "@/server/services/checkin.service";
import { acceptFriend, addFriend, listFriends, myFriendCode, removeFriend, sendSnack } from "@/server/services/friend.service";
import { claimQuest } from "@/server/services/quest.service";
import { getSeason } from "@/server/services/season.service";
import { getBusinessAnalytics, getWeekReport } from "@/server/services/business-admin.service";
import { resetRateLimits } from "@/server/rate-limit";
import { asSession, db, day, makeUser, makeWorld, near } from "./world";

afterAll(() => db.$disconnect());
beforeEach(() => resetRateLimits());

const name = async (id: string) => (await db.profile.findUniqueOrThrow({ where: { userId: id } })).username;
const ledgerMatches = async (id: string) => {
  const [u, sum] = await Promise.all([db.user.findUniqueOrThrow({ where: { id } }), db.xPTransaction.aggregate({ where: { userId: id }, _sum: { amount: true } })]);
  expect(u.totalXp).toBe(sum._sum.amount ?? 0);
};
const makeFriends = async (a: string, b: string) => addFriend(a, { username: await name(b), code: (await myFriendCode(b)).code });
const visit = async (id: string, businessId: string, when: Date) => {
  resetRateLimits();
  const r = await performCheckin(id, { businessId, position: near() }, when);
  if (!r.ok) throw new Error(r.code);
  return r;
};

describe("friends", () => {
  it("a code from the other phone makes you friends at once; an old or invented one doesn't", async () => {
    const [ana, ben] = [await makeUser(), await makeUser()];
    const old = await myFriendCode(ben.id, new Date(Date.now() - 20 * 60_000));
    await expect(addFriend(ana.id, { username: await name(ben.id), code: old.code })).rejects.toThrow(/too old/);
    await expect(addFriend(ana.id, { username: await name(ben.id), code: (await myFriendCode(ana.id)).code })).rejects.toThrow(/too old/);
    expect((await makeFriends(ana.id, ben.id)).status).toBe("friends");
    for (const [me, other] of [[ana, ben], [ben, ana]] as const) expect((await listFriends(me.id)).friends.map((f) => f.id)).toEqual([other.id]);
    await removeFriend(ben.id, ana.id);
    expect((await listFriends(ana.id)).friends).toEqual([]);
  });

  it("a username alone only asks, and the other person decides", async () => {
    const [ana, ben, cai] = [await makeUser(), await makeUser(), await makeUser()];
    expect((await addFriend(ana.id, { username: await name(ben.id) })).status).toBe("asked");
    expect((await listFriends(ana.id)).outgoing.map((p) => p.id)).toEqual([ben.id]);
    expect((await listFriends(ben.id)).incoming.map((p) => p.id)).toEqual([ana.id]);
    await expect(acceptFriend(ana.id, ben.id)).rejects.toThrow(/couldn't be found/); // you can't accept your own request
    await acceptFriend(ben.id, ana.id);
    expect((await listFriends(ana.id)).friends).toHaveLength(1);
    // Asking someone who already asked you is a yes.
    await addFriend(cai.id, { username: await name(ana.id) });
    expect((await addFriend(ana.id, { username: await name(cai.id) })).status).toBe("friends");
    // Someone who doesn't take requests can still be added in person.
    const dan = await makeUser();
    await db.profile.update({ where: { userId: dan.id }, data: { allowFriendRequests: false } });
    await expect(addFriend(ana.id, { username: await name(dan.id) })).rejects.toThrow(/in person/);
    expect((await makeFriends(ana.id, dan.id)).status).toBe("friends");
    await expect(addFriend(ana.id, { username: await name(ana.id) })).rejects.toThrow(/That's you/);
  });

  it("never shows where someone is now, or anything they keep to themselves", async () => {
    const w = await makeWorld();
    const [ana, ben] = [await makeUser(), await makeUser()];
    await makeFriends(ana.id, ben.id);
    await visit(ben.id, w.business.id, day(5));
    const seen = async (when: Date) => (await listFriends(ana.id, when)).friends[0]!;
    expect((await seen(day(5, 13))).last).toBeNull();
    expect((await seen(day(6))).last).toMatchObject({ day: "2026-11-06", place: { slug: w.business.slug } });
    await db.profile.update({ where: { userId: ben.id }, data: { shareActivity: false } });
    expect(await seen(day(6))).toMatchObject({ last: null, placesThisWeek: null });
  });
});

describe("going together", () => {
  it("pays each friend once a day, and keeps the ledger right", async () => {
    const w = await makeWorld();
    const [ana, ben, cai] = [await makeUser(), await makeUser(), await makeUser()];
    await makeFriends(ana.id, ben.id);
    await visit(cai.id, w.business.id, day(0, 12)); // not a friend
    expect((await visit(ana.id, w.business.id, day(0, 12))).together).toBeNull();
    const r = await visit(ben.id, w.business.id, new Date(day(0, 12).getTime() + 20 * 60_000));
    expect(r.together).toMatchObject({ xp: 40 });
    expect(r.awards.find((a) => a.source === "TOGETHER")?.amount).toBe(40);
    for (const u of [ana, ben]) {
      expect(await db.xPTransaction.count({ where: { userId: u.id, source: "TOGETHER" } })).toBe(1);
      await ledgerMatches(u.id);
    }
    expect(await db.notification.count({ where: { userId: ana.id, title: { contains: "joined you at" } } })).toBe(1);
    expect(await db.xPTransaction.count({ where: { userId: cai.id, source: "TOGETHER" } })).toBe(0);
    // Too far apart in time.
    await visit(ana.id, w.business.id, day(1, 9));
    expect((await visit(ben.id, w.business.id, day(1, 12))).together).toBeNull();
    // The owner sees it.
    const { report } = await getWeekReport(asSession(w.owner), w.business.id, 1, day(9));
    expect(report.withFriend).toBe(0); // 1 November is a Sunday, the week before
    expect((await getWeekReport(asSession(w.owner), w.business.id, 2, day(9))).report.withFriend).toBe(2);
    // The owner's chart: new faces are counted on the day of their very first visit only.
    const { series, totals } = await getBusinessAnalytics(asSession(w.owner), w.business.id, 30, day(9));
    expect(series.reduce((sum, d) => sum + d.checkins, 0)).toBe(totals.checkins);
    expect(series.reduce((sum, d) => sum + d.fresh, 0)).toBe(totals.uniqueVisitors);
    expect(totals.checkins).toBeGreaterThan(totals.uniqueVisitors);
  });

  it("two friends tapping at the same moment still get it exactly once each", async () => {
    const w = await makeWorld();
    const [ana, ben] = [await makeUser(), await makeUser()];
    await makeFriends(ana.id, ben.id);
    resetRateLimits();
    await Promise.all([ana, ben].map((u) => performCheckin(u.id, { businessId: w.business.id, position: near() }, day(2))));
    for (const u of [ana, ben]) {
      expect(await db.xPTransaction.count({ where: { userId: u.id, source: "TOGETHER" } })).toBe(1);
      await ledgerMatches(u.id);
    }
  });
});

describe("caring for a Kin", () => {
  it("snacks come from visits, make a Kin happy, and never make it grow", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const r = await visit(u.id, w.business.id, day(0));
    expect(r.snack).toBe("pandesal");
    const uk = await db.userKin.findFirstOrThrow({ where: { userId: u.id } });
    const growth = [uk.level, uk.xp, uk.stage];
    await db.kinSpecies.update({ where: { id: uk.speciesId }, data: { favouriteSnack: "pandesal" } });
    const fed = await careForKin(u.id, uk.id, { action: "feed", snack: "pandesal" }, day(0, 13));
    expect(fed).toMatchObject({ care: { hearts: 5, fed: 1, favourite: "pandesal" }, snacks: { pandesal: 0 } });
    await expect(careForKin(u.id, uk.id, { action: "feed", snack: "pandesal" }, day(0, 13))).rejects.toThrow(/out of those/);
    const after = await db.userKin.findUniqueOrThrow({ where: { id: uk.id } });
    expect([after.level, after.xp, after.stage]).toEqual(growth);
    await expect(careForKin((await makeUser()).id, uk.id, { action: "pet" }, day(0))).rejects.toThrow(/couldn't be found/);

    // A happy buddy brings a little extra on the next visit, once a day.
    await careForKin(u.id, uk.id, { action: "pet" }, day(1, 9));
    const w2 = await makeWorld();
    const next = await visit(u.id, w.business.id, day(1, 10));
    expect(next.awards.filter((a) => a.source === "KIN_CARE")).toHaveLength(1);
    expect((await visit(u.id, w2.business.id, day(1, 16))).awards.filter((a) => a.source === "KIN_CARE")).toHaveLength(0);
    await ledgerMatches(u.id);
  });

  it("two quick taps can't eat the same snack twice", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await visit(u.id, w.business.id, day(0));
    const uk = await db.userKin.findFirstOrThrow({ where: { userId: u.id } });
    const out = await Promise.allSettled([1, 2, 3].map(() => careForKin(u.id, uk.id, { action: "feed", snack: "pandesal" }, day(0, 13))));
    expect(out.filter((o) => o.status === "fulfilled")).toHaveLength(1);
    expect((await getPantry(u.id)).pandesal).toBe(0);
  });

  it("a friend can be sent one snack a day", async () => {
    const w = await makeWorld();
    const [ana, ben] = [await makeUser(), await makeUser()];
    await visit(ana.id, w.business.id, day(0));
    await visit(ana.id, w.business.id, day(1));
    await expect(sendSnack(ana.id, ben.id, "pandesal", day(1, 14))).rejects.toThrow(/friends/);
    await makeFriends(ana.id, ben.id);
    await sendSnack(ana.id, ben.id, "pandesal", day(1, 14));
    await expect(sendSnack(ana.id, ben.id, "pandesal", day(1, 15))).rejects.toThrow(/already sent/);
    expect([(await getPantry(ana.id)).pandesal, (await getPantry(ben.id)).pandesal]).toEqual([1, 1]);
  });
});

describe("a season", () => {
  it("counts places that join, gives its Kin, and that Kin grows wherever it goes", async () => {
    const [a, b, c] = [await makeWorld(), await makeWorld(), await makeWorld()];
    await db.business.update({ where: { id: b.business.id }, data: { joinsSeason: false } });
    const kin = await db.kinSpecies.create({ data: { slug: `wind-${a.business.id}`, name: "Windy", title: "t", rarity: "LIMITED", personality: "p", lore: "l", maxLevel: 3, ability: { type: "discovery_bonus", name: "Tailwind", description: "", percent: 15, maxPerCheckin: 25 }, evolutions: { create: [{ stage: 1, name: "Paper", minLevel: 1, artworkKey: "simoy-1", description: "" }, { stage: 2, name: "Sky", minLevel: 2, artworkKey: "simoy-2", description: "" }] } } });
    const season = await db.season.create({ data: { slug: `s-${a.business.id}`, name: "Test wind", tagline: "t", story: "s", theme: "amihan", startsAt: day(-1), endsAt: day(20), kinSpeciesId: kin.id } });
    const quest = await db.quest.create({ data: { slug: `sq-${a.business.id}`, title: "Two places", description: "d", type: "SPECIAL", seasonId: season.id, startsAt: day(-1), endsAt: day(20), requirements: [{ type: "visit_in_season", count: 2 }], reward: { xp: 100, kinSpeciesId: kin.id } } });
    try {
      expect(await getSeason(day(3))).toMatchObject({ name: "Test wind", kin: { name: "Windy", artworkKey: "simoy-1" } });
      expect(await getSeason(day(25))).toBeNull();
      const u = await makeUser();
      await visit(u.id, a.business.id, day(0));
      expect((await visit(u.id, b.business.id, day(1))).questsCompleted.map((q) => q.questId)).not.toContain(quest.id);
      expect((await visit(u.id, c.business.id, day(2))).questsCompleted.map((q) => q.questId)).toContain(quest.id);
      expect((await claimQuest(u.id, quest.id, day(2, 14))).kinGranted).toBe("Windy");
      const uk = await db.userKin.findFirstOrThrow({ where: { userId: u.id, speciesId: kin.id } });
      expect((await visit(u.id, a.business.id, day(3))).buddy).toBeNull(); // still walking with the first Kin
      await db.user.update({ where: { id: u.id }, data: { activeKinId: uk.id } });
      const r = await visit(u.id, c.business.id, day(4));
      expect(r.buddy).toMatchObject({ speciesName: "Windy", levelAfter: 2, evolved: true });
      expect(r.kin?.speciesName).toBe("Testbrew");
    } finally {
      await db.season.delete({ where: { id: season.id } });
      await db.quest.delete({ where: { id: quest.id } }).catch(() => db.quest.update({ where: { id: quest.id }, data: { isActive: false } }));
    }
  });
});
