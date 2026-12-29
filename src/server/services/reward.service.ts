import "server-only";
import QRCode from "qrcode";
import {
  describeRequirementShort,
  isRewardAvailable,
  meetsRequirement,
  requirementProgress,
  rewardRequirementSchema,
  type EligibilityContext,
} from "@/lib/game";
import { db, type Tx } from "../db";
import { normalizeCode, randomCode, randomToken, sha256 } from "../crypto";
import { AppError, Errors } from "../errors";
import { notify } from "./notification.service";
import { audit } from "./audit";
import { track } from "../adapters/analytics";
import { requireBusinessAccess } from "../rbac";
import type { SessionUser } from "../auth/session";

export const REDEMPTION_TTL_MS = 10 * 60 * 1000;
const DAY_MS = 86_400_000;

export interface UnlockedReward {
  userRewardId: string;
  rewardId: string;
  title: string;
  businessName: string | null;
}

async function eligibilityContext(tx: Tx | typeof db, userId: string, reward: { businessId: string | null; kinSpeciesId: string | null; resetsKin: boolean }, now: Date) {
  const [user, userKin, quests, badges] = await Promise.all([
    tx.user.findUniqueOrThrow({ where: { id: userId }, select: { level: true } }),
    reward.kinSpeciesId ? tx.userKin.findUnique({ where: { userId_speciesId: { userId, speciesId: reward.kinSpeciesId } } }) : null,
    tx.questProgress.findMany({ where: { userId, status: { in: ["COMPLETED", "CLAIMED"] } }, select: { questId: true } }),
    tx.userBadge.findMany({ where: { userId }, select: { badge: { select: { slug: true } } } }),
  ]);
  // For Kin rewards, visits are counted within the current Kin cycle so a reset starts fresh.
  const visits = reward.resetsKin && userKin
    ? userKin.visits
    : reward.businessId
      ? await tx.checkIn.count({ where: { userId, businessId: reward.businessId, status: "VERIFIED", xpEarned: { gt: 0 } } })
      : 0;
  const ctx: EligibilityContext = {
    now,
    kinLevel: userKin?.level ?? null,
    visits,
    userLevel: user.level,
    completedQuestIds: quests.map((q) => q.questId),
    badgeSlugs: badges.map((b) => b.badge.slug),
  };
  return { ctx, userKin };
}

/** Create an entitlement + ledger entry. Returns null if already held for this cycle. */
export async function grantRewardInTx(tx: Tx, userId: string, rewardId: string, cycle: number, now: Date, source: string): Promise<UnlockedReward | null> {
  const reward = await tx.reward.findUnique({ where: { id: rewardId }, include: { business: { select: { name: true } } } });
  if (!reward || !isRewardAvailable(reward, now)) return null;
  const existing = await tx.userReward.findUnique({ where: { userId_rewardId_cycle: { userId, rewardId, cycle } } });
  if (existing) return null;
  const validity = reward.validityDays ? new Date(now.getTime() + reward.validityDays * DAY_MS) : null;
  const expiresAt = [validity, reward.expiresAt].filter((d): d is Date => Boolean(d)).sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
  const ur = await tx.userReward.create({ data: { userId, rewardId, cycle, unlockedAt: now, expiresAt } });
  await tx.rewardLedgerEntry.create({ data: { userId, rewardId, userRewardId: ur.id, action: "UNLOCKED", metadata: { source, cycle } } });
  await notify(
    [{ userId, type: "REWARD_UNLOCKED", title: "Reward unlocked!", body: reward.business ? `${reward.title} is waiting for you at ${reward.business.name}.` : `${reward.title} is waiting for you.`, href: "/rewards" }],
    tx,
  );
  return { userRewardId: ur.id, rewardId, title: reward.title, businessName: reward.business?.name ?? null };
}

/**
 * Unlock every reward the user now qualifies for. Scope to a business after a
 * check-in; with no scope, evaluates all active rewards (after quest claims).
 */
export async function evaluateRewardUnlocksInTx(tx: Tx, userId: string, now: Date, scope: { businessId?: string }) {
  const rewards = await tx.reward.findMany({
    where: { isActive: true, ...(scope.businessId ? { businessId: scope.businessId } : {}) },
  });
  const unlocked: UnlockedReward[] = [];
  for (const reward of rewards) {
    if (!isRewardAvailable(reward, now)) continue;
    const req = rewardRequirementSchema.safeParse(reward.requirement);
    if (!req.success) continue;
    const { ctx, userKin } = await eligibilityContext(tx, userId, reward, now);
    if (reward.resetsKin && !userKin) continue;
    const cycle = reward.resetsKin ? userKin!.cycle : 0;
    if (!meetsRequirement(req.data, ctx)) continue;
    const granted = await grantRewardInTx(tx, userId, reward.id, cycle, now, "eligibility");
    if (granted) unlocked.push(granted);
  }
  return unlocked;
}

// ─── Queries ───────────────────────────────────────────────────────────────

export async function expireStaleRewards(userId: string, now = new Date()) {
  const stale = await db.userReward.findMany({ where: { userId, status: "UNLOCKED", expiresAt: { lt: now } } });
  for (const ur of stale) {
    await db.$transaction([
      db.userReward.updateMany({ where: { id: ur.id, status: "UNLOCKED" }, data: { status: "EXPIRED" } }),
      db.rewardLedgerEntry.create({ data: { userId, rewardId: ur.rewardId, userRewardId: ur.id, action: "EXPIRED" } }),
    ]);
  }
}

export async function listRewardsForUser(userId: string, now = new Date()) {
  await expireStaleRewards(userId, now);
  const rewardInclude = {
    business: { select: { id: true, name: true, slug: true, category: { select: { slug: true } } } },
    kinSpecies: { select: { id: true, name: true, slug: true } },
  } as const;

  const entitlements = await db.userReward.findMany({
    where: { userId },
    include: { reward: { include: rewardInclude } },
    orderBy: { unlockedAt: "desc" },
    take: 100,
  });

  // Locked rewards worth chasing: from businesses the user has visited or Kins they own, plus LIBO-wide ones.
  const [visitedIds, ownedKins] = await Promise.all([
    db.checkIn.findMany({ where: { userId, status: "VERIFIED" }, distinct: ["businessId"], select: { businessId: true } }),
    db.userKin.findMany({ where: { userId }, select: { speciesId: true } }),
  ]);
  const candidates = await db.reward.findMany({
    where: {
      isActive: true,
      OR: [
        { businessId: { in: visitedIds.map((v) => v.businessId) } },
        { kinSpeciesId: { in: ownedKins.map((k) => k.speciesId) } },
        { businessId: null },
      ],
    },
    include: rewardInclude,
    take: 50,
  });
  const heldNow = new Set(entitlements.filter((e) => e.status === "UNLOCKED").map((e) => e.rewardId));
  const locked = [];
  for (const r of candidates) {
    if (heldNow.has(r.id) || !isRewardAvailable(r, now)) continue;
    const req = rewardRequirementSchema.safeParse(r.requirement);
    if (!req.success) continue;
    const { ctx, userKin } = await eligibilityContext(db, userId, r, now);
    const cycle = r.resetsKin ? (userKin?.cycle ?? 0) : 0;
    if (entitlements.some((e) => e.rewardId === r.id && e.cycle === cycle)) continue;
    locked.push({ reward: r, requirement: describeRequirementShort(req.data), progress: requirementProgress(req.data, ctx) });
  }

  return {
    available: entitlements.filter((e) => e.status === "UNLOCKED"),
    history: entitlements.filter((e) => e.status !== "UNLOCKED"),
    locked,
  };
}

// ─── Redemption ────────────────────────────────────────────────────────────

/**
 * Step 1 (user): create a single-use, short-lived redemption token.
 * The raw token is returned once; only its hash is stored. Starting a new
 * redemption cancels any previous pending one, so an old screenshot is useless.
 */
export async function startRedemption(userId: string, userRewardId: string, now = new Date()) {
  const ur = await db.userReward.findUnique({ where: { id: userRewardId }, include: { reward: { include: { business: true } } } });
  if (!ur || ur.userId !== userId) throw Errors.notFound("That reward");
  if (ur.status !== "UNLOCKED") throw new AppError("NOT_REDEEMABLE", "This reward has already been used or has expired.", 409);
  if (ur.expiresAt && ur.expiresAt < now) {
    await expireStaleRewards(userId, now);
    throw new AppError("EXPIRED", "This reward has expired.", 409);
  }
  if (!isRewardAvailable(ur.reward, now)) throw new AppError("UNAVAILABLE", "This reward is gone. The shop may have run out.", 409);

  const token = randomToken(32);
  const result = await db.$transaction(async (tx) => {
    await tx.rewardRedemption.updateMany({ where: { userRewardId, status: "PENDING" }, data: { status: "CANCELLED" } });
    let code = randomCode(6);
    for (let i = 0; i < 5; i++) {
      const clash = await tx.rewardRedemption.findFirst({ where: { code, status: "PENDING", businessId: ur.reward.businessId } });
      if (!clash) break;
      code = randomCode(6);
    }
    const red = await tx.rewardRedemption.create({
      data: {
        userRewardId,
        userId,
        rewardId: ur.rewardId,
        businessId: ur.reward.businessId,
        tokenHash: sha256(token),
        code,
        expiresAt: new Date(now.getTime() + REDEMPTION_TTL_MS),
      },
    });
    await tx.rewardLedgerEntry.create({ data: { userId, rewardId: ur.rewardId, userRewardId, redemptionId: red.id, action: "REDEMPTION_STARTED" } });
    return red;
  });
  track("reward_redemption_started", { userId, businessId: ur.reward.businessId, properties: { rewardId: ur.rewardId } });

  const qrSvg = await QRCode.toString(`libo://redeem/${token}`, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#291D25", light: "#FFFFFF" } });
  return { redemptionId: result.id, code: result.code, expiresAt: result.expiresAt.toISOString(), qrSvg, rewardTitle: ur.reward.title, businessName: ur.reward.business?.name ?? null };
}

export async function getRedemptionStatus(userId: string, redemptionId: string) {
  const r = await db.rewardRedemption.findUnique({ where: { id: redemptionId }, select: { userId: true, status: true, expiresAt: true, verifiedAt: true } });
  if (!r || r.userId !== userId) throw Errors.notFound("That redemption");
  const status = r.status === "PENDING" && r.expiresAt < new Date() ? "EXPIRED" : r.status;
  return { status, verifiedAt: r.verifiedAt?.toISOString() ?? null };
}

/**
 * Step 2 (business staff): verify a code or scanned token. Atomic: the PENDING→REDEEMED
 * transition and inventory decrement are conditional updates, so two devices
 * verifying the same code cannot both succeed.
 */
export async function verifyRedemption(staff: SessionUser, businessId: string, input: { code?: string; token?: string }, now = new Date()) {
  await requireBusinessAccess(staff, businessId, "STAFF");
  const where = input.token
    ? { tokenHash: sha256(input.token.replace(/^libo:\/\/redeem\//, "")) }
    : { code: normalizeCode(input.code ?? ""), businessId };
  const red = await db.rewardRedemption.findFirst({
    where,
    orderBy: { createdAt: "desc" },
    include: { reward: true, user: { select: { profile: { select: { displayName: true, username: true } } } } },
  });
  if (!red || red.businessId !== businessId) throw new AppError("CODE_NOT_FOUND", "We can't find that code. Ask your customer to open the reward again.", 404);
  if (red.status === "REDEEMED") throw new AppError("ALREADY_REDEEMED", "This reward was already redeemed.", 409);
  if (red.status !== "PENDING") throw new AppError("CODE_INVALID", "This code is no longer valid. Ask your customer to open the reward again.", 409);
  if (red.expiresAt < now) {
    await db.rewardRedemption.updateMany({ where: { id: red.id, status: "PENDING" }, data: { status: "EXPIRED" } });
    throw new AppError("CODE_EXPIRED", "This code is too old. Ask your customer to open the reward again.", 409);
  }

  const outcome = await db.$transaction(async (tx) => {
    const flipped = await tx.rewardRedemption.updateMany({
      where: { id: red.id, status: "PENDING" },
      data: { status: "REDEEMED", verifiedAt: now, verifiedById: staff.id, verifyMethod: input.token ? "QR" : "CODE" },
    });
    if (flipped.count !== 1) throw new AppError("ALREADY_REDEEMED", "This reward was already redeemed.", 409);
    const ur = await tx.userReward.updateMany({ where: { id: red.userRewardId, status: "UNLOCKED" }, data: { status: "REDEEMED", redeemedAt: now } });
    if (ur.count !== 1) throw new AppError("NOT_REDEEMABLE", "This reward can't be used any more.", 409);
    const inv = await tx.reward.updateMany({
      // Unlimited rewards have no count to compare with; limited ones stop exactly at the limit, even with two phones scanning.
      where: { id: red.rewardId, ...(red.reward.inventory === null ? { inventory: null } : { redeemedCount: { lt: red.reward.inventory } }) },
      data: { redeemedCount: { increment: 1 } },
    });
    if (inv.count !== 1) throw new AppError("OUT_OF_STOCK", "This reward has run out.", 409);
    await tx.rewardLedgerEntry.create({ data: { userId: red.userId, rewardId: red.rewardId, userRewardId: red.userRewardId, redemptionId: red.id, action: "REDEEMED", actorId: staff.id } });

    let kinReset: { name: string; cycle: number } | null = null;
    if (red.reward.resetsKin && red.reward.kinSpeciesId) {
      const uk = await tx.userKin.findUnique({ where: { userId_speciesId: { userId: red.userId, speciesId: red.reward.kinSpeciesId } }, include: { species: true } });
      if (uk) {
        const cycle = uk.cycle + 1;
        await tx.kinCycleRecord.create({ data: { userKinId: uk.id, userId: red.userId, cycle, redemptionId: red.id, visits: uk.visits } });
        await tx.userKin.update({ where: { id: uk.id }, data: { level: 1, xp: 0, stage: 1, cycle, visits: 0, status: "ACTIVE", maxedAt: null } });
        kinReset = { name: uk.species.name, cycle };
      }
    }
    await notify(
      [
        {
          userId: red.userId,
          type: "REWARD_REDEEMED",
          title: "Enjoy your reward!",
          body: kinReset ? `${red.reward.title}. ${kinReset.name} is starting journey #${kinReset.cycle + 1}.` : red.reward.title,
          href: "/rewards",
        },
      ],
      tx,
    );
    await audit({ actorId: staff.id, action: "reward.redeemed", entityType: "RewardRedemption", entityId: red.id, metadata: { businessId, rewardId: red.rewardId } }, tx);
    return { kinReset };
  });

  track("reward_redeemed", { userId: red.userId, businessId, properties: { rewardId: red.rewardId, method: input.token ? "QR" : "CODE" } });
  return {
    redemptionId: red.id,
    rewardTitle: red.reward.title,
    explorer: red.user.profile?.displayName ?? red.user.profile?.username ?? "Explorer",
    kinReset: outcome.kinReset,
  };
}
