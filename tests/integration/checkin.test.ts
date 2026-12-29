import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { performCheckin } from "@/server/services/checkin.service";
import { claimQuest } from "@/server/services/quest.service";
import { currentCheckinCode } from "@/server/checkin-code";
import { resetRateLimits } from "@/server/rate-limit";
import { db, day, makeUser, makeWorld, near } from "./world";

afterAll(() => db.$disconnect());
beforeEach(() => resetRateLimits());

async function ledgerTotal(userId: string) {
  return (await db.xPTransaction.aggregate({ where: { userId }, _sum: { amount: true } }))._sum.amount ?? 0;
}

describe("check-in flow (server-authoritative)", () => {
  it("Discover → Visit → Check-in → XP → Kin progression, with an auditable ledger", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const r = await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.isFirstVisit).toBe(true);
    expect(r.kin?.collected).toBe(true);
    expect(r.kin?.levelAfter).toBe(2); // 150 kin XP ≥ 100 for level 2
    expect(r.kin?.evolved).toBe(true);
    expect(r.awards.map((a) => a.source)).toEqual(expect.arrayContaining(["CHECKIN_FIRST_VISIT", "NEW_CATEGORY", "DAILY_EXPLORATION"]));

    const user = await db.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(user.totalXp).toBe(await ledgerTotal(u.id)); // cached projection == ledger
    expect(user.activeKinId).toBe(r.kin?.userKinId); // first Kin becomes buddy
    const ci = await db.checkIn.findUniqueOrThrow({ where: { id: r.checkInId } });
    expect(ci.status).toBe("VERIFIED");
    expect(ci.method).toBe("GPS");
    expect(ci.distanceM).toBeLessThan(20);
  });

  it("rejects check-ins from too far away and records them without XP", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const r = await performCheckin(u.id, { businessId: w.business.id, position: near(0.01) }, day(0));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.code).toBe("TOO_FAR");
    expect(await ledgerTotal(u.id)).toBe(0);
    expect(await db.checkIn.count({ where: { userId: u.id, status: "REJECTED" } })).toBe(1);
  });

  it("prevents duplicates (cooldown) and caps XP per business per day", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0, 9));
    const dup = await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0, 10));
    expect(!dup.ok && dup.code).toBe("COOLDOWN");
    const later = await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0, 15));
    expect(later.ok).toBe(true);
    if (later.ok) {
      expect(later.xpEligible).toBe(false);
      expect(later.xpTotalGained).toBe(0);
      expect(later.kin?.xpGained).toBe(0);
    }
  });

  it("flags impossible travel", async () => {
    const w = await makeWorld();
    const w2 = await makeWorld();
    await db.businessLocation.updateMany({ where: { businessId: w2.business.id }, data: { lat: 10.3157, lng: 123.8854 } }); // Cebu
    const u = await makeUser();
    await performCheckin(u.id, { businessId: w2.business.id, position: { lat: 10.3158, lng: 123.8854, accuracyM: 10 } }, day(0, 9));
    const r = await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0, 10));
    expect(!r.ok && r.code).toBe("IMPOSSIBLE_TRAVEL");
    expect(!r.ok && r.status).toBe("FLAGGED");
    expect(await db.auditLog.count({ where: { action: "checkin.flagged", actorId: u.id } })).toBe(1);
  });

  it("accepts a valid rotating in-store code without GPS and rejects a wrong one", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const now = day(0);
    const bad = await performCheckin(u.id, { businessId: w.business.id, position: null, code: "ZZZZZZ" }, now);
    expect(!bad.ok && bad.code).toBe("INVALID_CODE");
    const { code } = currentCheckinCode(w.business.checkinSecret, w.business.id, 60, now.getTime());
    const ok = await performCheckin(u.id, { businessId: w.business.id, position: null, code }, now);
    expect(ok.ok && ok.method).toBe("QR");
  });

  it("is idempotent for offline retries (same clientRequestId never double-awards)", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const input = { businessId: w.business.id, position: near(), clientRequestId: "req-12345678", clientCapturedAt: day(0).toISOString() };
    const a = await performCheckin(u.id, input, new Date(day(0).getTime() + 60_000));
    const before = await ledgerTotal(u.id);
    const b = await performCheckin(u.id, input, new Date(day(0).getTime() + 120_000));
    expect(a.ok && b.ok).toBe(true);
    expect(b.ok && b.replayed).toBe(true);
    expect(await ledgerTotal(u.id)).toBe(before);
    expect(await db.checkIn.count({ where: { userId: u.id } })).toBe(1);
  });

  it("serialises concurrent submissions so only one passes", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    const results = await Promise.all([1, 2, 3].map(() => performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0))));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  it("advances quests and claims them exactly once", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(0));
    const second = await performCheckin(u.id, { businessId: w.business.id, position: near() }, day(1));
    expect(second.ok && second.questsCompleted.map((q) => q.questId)).toContain(w.quest.id);
    const claim = await claimQuest(u.id, w.quest.id, day(1, 13));
    expect(claim.xp).toBe(250);
    await expect(claimQuest(u.id, w.quest.id, day(1, 14))).rejects.toMatchObject({ code: "ALREADY_CLAIMED" });
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).totalXp).toBe(await ledgerTotal(u.id));
  });

  it("ignores client-provided XP or level fields (strict input schema)", async () => {
    const w = await makeWorld();
    const u = await makeUser();
    await expect(performCheckin(u.id, { businessId: w.business.id, position: near(), xp: 99999 } as never, day(0))).rejects.toThrow();
  });
});
