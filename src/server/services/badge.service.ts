import "server-only";
import { badgeCriteriaSchema, isBadgeEarned, localDayOfWeek, type ExplorerStats, type RarityName } from "@/lib/game";
import { db, type Tx } from "../db";
import { notify } from "./notification.service";

const TZ = "Asia/Manila";

/** Aggregate stats used by badge criteria. All derived from verified, server-side records. */
export async function computeExplorerStats(tx: Tx | typeof db, userId: string): Promise<ExplorerStats> {
  const verified = { userId, status: "VERIFIED" as const };
  const [checkins, visited, kins, cycles, redeemed, quests, recent] = await Promise.all([
    tx.checkIn.count({ where: verified }),
    tx.checkIn.findMany({
      where: verified,
      distinct: ["businessId"],
      select: { businessId: true, flags: true, business: { select: { neighborhoodId: true, category: { select: { slug: true } } } } },
    }),
    tx.userKin.findMany({ where: { userId }, select: { species: { select: { rarity: true } } } }),
    tx.kinCycleRecord.count({ where: { userId } }),
    tx.userReward.count({ where: { userId, status: "REDEEMED" } }),
    tx.questProgress.count({ where: { userId, status: { in: ["COMPLETED", "CLAIMED"] } } }),
    tx.checkIn.findMany({ where: { ...verified, xpEarned: { gt: 0 } }, select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 500 }),
  ]);
  const hiddenGemVisits = await tx.checkIn.findMany({ where: { ...verified, flags: { has: "hidden_gem" } }, distinct: ["businessId"], select: { businessId: true } });

  const categoryVisits: Record<string, number> = {};
  const neighborhoods = new Set<string>();
  for (const v of visited) {
    const slug = v.business.category.slug;
    categoryVisits[slug] = (categoryVisits[slug] ?? 0) + 1;
    if (v.business.neighborhoodId) neighborhoods.add(v.business.neighborhoodId);
  }
  const weekendVisits = recent.filter((c) => [0, 6].includes(localDayOfWeek(c.createdAt, TZ))).length;

  return {
    checkins,
    distinctBusinesses: visited.length,
    categoryVisits,
    kinRarities: kins.map((k) => k.species.rarity as RarityName),
    kinCycles: cycles,
    rewardsRedeemed: redeemed,
    hiddenGems: hiddenGemVisits.length,
    neighborhoods: neighborhoods.size,
    weekendVisits,
    questsCompleted: quests,
  };
}

export interface EarnedBadge {
  slug: string;
  name: string;
  icon: string;
  xpReward: number;
}

/** Award any newly earned badges. Returns the badges awarded (XP is added by the caller). */
export async function evaluateBadgesInTx(tx: Tx, userId: string): Promise<EarnedBadge[]> {
  const [badges, owned] = await Promise.all([tx.badge.findMany(), tx.userBadge.findMany({ where: { userId }, select: { badgeId: true } })]);
  const ownedIds = new Set(owned.map((o) => o.badgeId));
  const candidates = badges.filter((b) => !ownedIds.has(b.id));
  if (!candidates.length) return [];
  const stats = await computeExplorerStats(tx, userId);
  const earned: EarnedBadge[] = [];
  for (const b of candidates) {
    const c = badgeCriteriaSchema.safeParse(b.criteria);
    if (c.success && isBadgeEarned(c.data, stats)) {
      await tx.userBadge.create({ data: { userId, badgeId: b.id } });
      earned.push({ slug: b.slug, name: b.name, icon: b.icon, xpReward: b.xpReward });
    }
  }
  if (earned.length)
    await notify(earned.map((b) => ({ userId, type: "BADGE_EARNED" as const, title: `Badge earned: ${b.name}`, body: "Added to your profile.", href: "/profile" })), tx);
  return earned;
}

export async function awardBadgeBySlugInTx(tx: Tx, userId: string, slug: string) {
  const badge = await tx.badge.findUnique({ where: { slug } });
  if (!badge) return null;
  const exists = await tx.userBadge.findUnique({ where: { userId_badgeId: { userId, badgeId: badge.id } } });
  if (exists) return null;
  await tx.userBadge.create({ data: { userId, badgeId: badge.id } });
  return badge;
}
