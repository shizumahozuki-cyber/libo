import "server-only";
import { z } from "zod";
import { isoWeekKey } from "@/lib/game";
import { db } from "../db";
import { friendIds } from "./friend.service";

export const leaderboardQuerySchema = z.object({
  period: z.enum(["weekly", "monthly", "all"]).default("weekly"),
  scope: z.enum(["global", "city", "friends", "category"]).default("global"),
  metric: z.enum(["xp", "discoveries"]).default("xp"),
  category: z.string().max(40).optional(),
});
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

function periodStart(period: LeaderboardQuery["period"], now: Date): Date | null {
  if (period === "all") return null;
  if (period === "monthly") return new Date(now.getTime() - 30 * 86_400_000);
  return new Date(now.getTime() - 7 * 86_400_000);
}

/**
 * Rankings are by real exploration only (XP and discoveries) — never by money.
 * Private profiles are excluded from public boards.
 */
export async function getLeaderboard(userId: string, q: LeaderboardQuery, now = new Date()) {
  const since = periodStart(q.period, now);
  const me = await db.profile.findUnique({ where: { userId }, select: { cityId: true } });
  let userFilter: string[] | null = null;
  if (q.scope === "friends") {
    userFilter = [userId, ...(await friendIds(userId))];
  }
  const visibleUsers = {
    profile: {
      is: {
        // Friends see each other unless someone chose "Only me"; everyone else sees public profiles.
        visibility: q.scope === "friends" ? { not: "PRIVATE" as const } : ("PUBLIC" as const),
        ...(q.scope === "city" && me?.cityId ? { cityId: me.cityId } : {}),
      },
    },
    ...(userFilter ? { id: { in: userFilter } } : {}),
  };

  let rows: { userId: string; score: number }[] = [];
  if (q.metric === "xp" && q.scope !== "category") {
    if (!since) {
      const users = await db.user.findMany({ where: visibleUsers, orderBy: { totalXp: "desc" }, take: 50, select: { id: true, totalXp: true } });
      rows = users.map((u) => ({ userId: u.id, score: u.totalXp }));
    } else {
      const g = await db.xPTransaction.groupBy({ by: ["userId"], where: { createdAt: { gte: since }, user: visibleUsers }, _sum: { amount: true }, orderBy: { _sum: { amount: "desc" } }, take: 50 });
      rows = g.map((r) => ({ userId: r.userId, score: r._sum.amount ?? 0 }));
    }
  } else {
    const g = await db.checkIn.groupBy({
      by: ["userId"],
      where: { status: "VERIFIED", ...(since ? { createdAt: { gte: since } } : {}), user: visibleUsers, ...(q.scope === "category" && q.category ? { business: { category: { slug: q.category } } } : {}) },
      _count: { businessId: true },
      orderBy: { _count: { businessId: "desc" } },
      take: 50,
    });
    rows = g.map((r) => ({ userId: r.userId, score: r._count.businessId }));
  }

  const profiles = await db.profile.findMany({ where: { userId: { in: rows.map((r) => r.userId) } }, select: { userId: true, displayName: true, username: true, avatarUrl: true, user: { select: { level: true } } } });
  const entries = rows
    .filter((r) => r.score > 0)
    .map((r, i) => {
      const p = profiles.find((x) => x.userId === r.userId);
      return { rank: i + 1, userId: r.userId, displayName: p?.displayName ?? "Explorer", username: p?.username ?? "", avatarUrl: p?.avatarUrl ?? null, level: p?.user.level ?? 1, score: r.score, isMe: r.userId === userId };
    });
  return { period: q.period, scope: q.scope, metric: q.metric, weekKey: isoWeekKey(now, "Asia/Manila"), entries, me: entries.find((e) => e.isMe) ?? null };
}
