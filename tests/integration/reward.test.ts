import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { performCheckin } from "@/server/services/checkin.service";
import { startRedemption, verifyRedemption } from "@/server/services/reward.service";
import { getWeekReport } from "@/server/services/business-admin.service";
import { resetRateLimits } from "@/server/rate-limit";
import { asSession, db, day, makeUser, makeWorld, near } from "./world";

afterAll(() => db.$disconnect());
beforeEach(() => resetRateLimits());

async function maxOut(userId: string, businessId: string, startDay = 0) {
  // Kin max level 3 needs kinXp(3) = round(100 * 2^1.15) = 222 → first visit (150) + one return (120).
  for (let d = startDay; d < startDay + 2; d++) {
    resetRateLimits();
    const r = await performCheckin(userId, { businessId, position: near() }, day(d));
    if (!r.ok) throw new Error(r.code);
    if (d === startDay + 1) return r;
  }
  throw new Error("unreachable");
}

describe("Max Kin → Reward → Redemption → Reset", () => {
  it("runs the full loop with an immutable reward ledger and Evolution Record", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const last = await maxOut(u.id, w.business.id);
    expect(last.ok && last.kin?.reachedMax).toBe(true);
    expect(last.ok && last.rewardsUnlocked.map((r) => r.rewardId)).toContain(w.reward.id);

    const ur = await db.userReward.findFirstOrThrow({ where: { userId: u.id, rewardId: w.reward.id } });
    const red = await startRedemption(u.id, ur.id, day(2));
    expect(red.code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect(await db.rewardRedemption.findFirst({ where: { tokenHash: red.code } })).toBeNull(); // raw token never stored

    const staff = asSession(w.owner);
    const out = await verifyRedemption(staff, w.business.id, { code: red.code }, new Date(day(2).getTime() + 60_000));
    expect(out.kinReset?.cycle).toBe(1);

    const kin = await db.userKin.findFirstOrThrow({ where: { userId: u.id, speciesId: w.species.id } });
    expect([kin.level, kin.xp, kin.stage, kin.cycle, kin.visits]).toEqual([1, 0, 1, 1, 0]);
    expect(await db.kinCycleRecord.count({ where: { userKinId: kin.id } })).toBe(1);
    const ledger = await db.rewardLedgerEntry.findMany({ where: { userId: u.id, rewardId: w.reward.id }, orderBy: { createdAt: "asc" } });
    expect(ledger.map((l) => l.action)).toEqual(["UNLOCKED", "REDEMPTION_STARTED", "REDEEMED"]);
    expect((await db.reward.findUniqueOrThrow({ where: { id: w.reward.id } })).redeemedCount).toBe(1);

    // Same code can't be used twice (a screenshot is worthless).
    await expect(verifyRedemption(staff, w.business.id, { code: red.code }, new Date(day(2).getTime() + 120_000))).rejects.toMatchObject({ code: "ALREADY_REDEEMED" });

    // After the reset, the journey can be completed again and unlocks the reward for cycle 1.
    const again = await maxOut(u.id, w.business.id, 3);
    expect(again.ok && again.rewardsUnlocked.length).toBe(1);
    expect(await db.userReward.count({ where: { userId: u.id, rewardId: w.reward.id } })).toBe(2);
  });

  it("rejects verification by someone who is not staff of that business", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await maxOut(u.id, w.business.id);
    const ur = await db.userReward.findFirstOrThrow({ where: { userId: u.id } });
    const red = await startRedemption(u.id, ur.id, day(2));
    const stranger = await makeUser("BUSINESS_OWNER");
    await expect(verifyRedemption(asSession(stranger), w.business.id, { code: red.code }, day(2))).rejects.toThrow(/access/i);
  });

  it("expires codes after 10 minutes and invalidates older codes when a new one is generated", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await maxOut(u.id, w.business.id);
    const ur = await db.userReward.findFirstOrThrow({ where: { userId: u.id } });
    const staff = asSession(w.owner);
    const first = await startRedemption(u.id, ur.id, day(2));
    await expect(verifyRedemption(staff, w.business.id, { code: first.code }, new Date(day(2).getTime() + 11 * 60_000))).rejects.toMatchObject({ code: "CODE_EXPIRED" });
    const second = await startRedemption(u.id, ur.id, day(2, 13));
    const third = await startRedemption(u.id, ur.id, day(2, 13));
    await expect(verifyRedemption(staff, w.business.id, { code: second.code }, day(2, 13))).rejects.toMatchObject({ code: expect.stringMatching(/^CODE_(INVALID|NOT_FOUND)$/) });
    await expect(verifyRedemption(staff, w.business.id, { code: third.code }, day(2, 13))).resolves.toBeTruthy();
  });

  it("respects inventory", async () => {
    const w = await makeWorld();
    await db.reward.update({ where: { id: w.reward.id }, data: { inventory: 1, redeemedCount: 1 } });
    const u = await makeUser();
    const last = await maxOut(u.id, w.business.id);
    expect(last.ok && last.rewardsUnlocked).toHaveLength(0);
  });
});

describe("rewards without a limit", () => {
  it("can be redeemed (an owner chose \"No limit\")", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const r = await db.reward.create({ data: { businessId: w.business.id, title: "10% off", description: "d", terms: "t", requirement: { type: "visits", count: 1 }, inventory: null, validityDays: null } });
    await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0));
    const ur = await db.userReward.findFirstOrThrow({ where: { userId: u.id, rewardId: r.id } });
    const red = await startRedemption(u.id, ur.id, day(0, 13));
    await expect(verifyRedemption(asSession(w.owner), w.business.id, { code: red.code }, day(0, 13))).resolves.toMatchObject({ rewardTitle: "10% off", kinReset: null });
    expect((await db.reward.findUniqueOrThrow({ where: { id: r.id } })).redeemedCount).toBe(1);
  });
});

describe("the owner's week", () => {
  it("adds up real check-ins, refusals and rewards", async () => {
    const w = await makeWorld();
    await db.reward.update({ where: { id: w.reward.id }, data: { costCents: 5_500 } });
    const [ana, ben] = [await makeUser(), await makeUser()];
    // 1 November 2026 is a Sunday; the report week starts on Monday 2 November (day 1).
    const visit = (id: string, when: Date, position = near()) => (resetRateLimits(), performCheckin(id, { businessId: w.business.id, position }, when));
    await visit(ana.id, day(0)); // Sunday, the week before
    await visit(ana.id, day(1, 7)); // Monday 7 AM: still Sunday in UTC
    await visit(ben.id, day(3));
    await visit(ben.id, day(4), { lat: 14.6, lng: 121.05, accuracyM: 10 }); // from home
    const ur = await db.userReward.findFirstOrThrow({ where: { userId: ana.id, rewardId: w.reward.id } });
    const red = await startRedemption(ana.id, ur.id, day(2));
    await verifyRedemption(asSession(w.owner), w.business.id, { code: red.code }, day(2));

    const { report: r, kin } = await getWeekReport(asSession(w.owner), w.business.id, 1, day(9));
    expect(r).toMatchObject({ from: "2026-11-02", to: "2026-11-08", complete: true, visits: 2, visitsBefore: 1, people: 2, newFaces: 1, cameBack: 1, rewardsUsed: 1, rewardCostCents: 5_500, refused: [{ kind: "far", count: 1 }] });
    expect(r.days.map((d) => d.visits)).toEqual([1, 0, 1, 0, 0, 0, 0]);
    expect(kin).toMatchObject({ name: "Testbrew", raising: 2 });
    await expect(getWeekReport(asSession(await makeUser()), w.business.id, 1, day(9))).rejects.toThrow(/access/i);
  });
});
