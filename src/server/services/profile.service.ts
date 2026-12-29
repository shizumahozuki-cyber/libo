import "server-only";
import { z } from "zod";
import { displayStreak, explorerTitle, levelProgress, localDateKey } from "@/lib/game";
import type { MeDTO } from "@/types/dto";
import { db } from "../db";
import { Errors } from "../errors";
import { getGameConfig } from "./config.service";
import { track } from "../adapters/analytics";

export const CATEGORY_SLUGS = ["coffee", "food", "shopping", "entertainment", "fitness", "travel", "arts", "nature", "nightlife", "family", "gaming", "lifestyle"] as const;

export const onboardingSchema = z
  .object({
    displayName: z.string().trim().min(2, "At least 2 characters.").max(30),
    username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "3–20 letters, numbers or underscores."),
    citySlug: z.string().max(40).nullable(),
    interests: z.array(z.enum(CATEGORY_SLUGS)).min(1, "Pick at least one interest.").max(12),
    avatarUrl: z.string().max(300).nullable().optional(),
    locationEnabled: z.boolean(),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(2).max(30).optional(),
    bio: z.string().trim().max(160).nullable().optional(),
    citySlug: z.string().max(40).nullable().optional(),
    interests: z.array(z.enum(CATEGORY_SLUGS)).max(12).optional(),
    visibility: z.enum(["PUBLIC", "FOLLOWERS", "PRIVATE"]).optional(),
    shareActivity: z.boolean().optional(),
    allowFriendRequests: z.boolean().optional(),
    personalizedRecs: z.boolean().optional(),
    locationEnabled: z.boolean().optional(),
    notificationsEnabled: z.boolean().optional(),
  })
  .strict();

async function cityIdFor(slug: string | null | undefined) {
  if (slug === undefined) return undefined;
  if (slug === null) return null;
  const c = await db.city.findUnique({ where: { slug } });
  if (!c) throw Errors.invalid("Unknown city.");
  return c.id;
}

export async function completeOnboarding(userId: string, input: z.infer<typeof onboardingSchema>) {
  const clash = await db.profile.findFirst({ where: { username: input.username, NOT: { userId } } });
  if (clash) throw Errors.conflict("That username is taken — try another.");
  const cityId = await cityIdFor(input.citySlug);
  await db.profile.update({
    where: { userId },
    data: { displayName: input.displayName, username: input.username, cityId, interests: input.interests, avatarUrl: input.avatarUrl ?? undefined, locationEnabled: input.locationEnabled, onboardedAt: new Date() },
  });
  track("onboarding_completed", { userId, properties: { interests: input.interests.length, location: input.locationEnabled } });
}

export async function updateProfile(userId: string, input: z.infer<typeof updateProfileSchema>) {
  const { citySlug, ...rest } = input;
  await db.profile.update({ where: { userId }, data: { ...rest, cityId: await cityIdFor(citySlug) } });
}

export async function getMe(userId: string): Promise<MeDTO> {
  const cfg = await getGameConfig();
  const u = await db.user.findUniqueOrThrow({
    where: { id: userId },
    include: {
      profile: { include: { city: true } },
      streak: true,
      activeKin: { include: { species: { include: { evolutions: true } } } },
      staffOf: { include: { business: { select: { id: true, slug: true, name: true, status: true } } } },
    },
  });
  const [placesVisited, kins, badges, redeemed, checkins, hoods, followers, following, unread] = await Promise.all([
    db.checkIn.findMany({ where: { userId, status: "VERIFIED" }, distinct: ["businessId"], select: { businessId: true } }).then((r) => r.length),
    db.userKin.count({ where: { userId } }),
    db.userBadge.count({ where: { userId } }),
    db.userReward.count({ where: { userId, status: "REDEEMED" } }),
    db.checkIn.count({ where: { userId, status: "VERIFIED" } }),
    db.checkIn.findMany({ where: { userId, status: "VERIFIED", business: { neighborhoodId: { not: null } } }, distinct: ["businessId"], select: { business: { select: { neighborhoodId: true } } } }).then((r) => new Set(r.map((x) => x.business.neighborhoodId)).size),
    db.follow.count({ where: { followingId: userId } }),
    db.follow.count({ where: { followerId: userId } }),
    db.notification.count({ where: { userId, readAt: null } }),
  ]);
  const lp = levelProgress(u.totalXp, cfg.levels);
  const p = u.profile!;
  const ak = u.activeKin;
  const akEvo = ak?.species.evolutions.find((e) => e.stage === ak.stage);
  const today = localDateKey(new Date(), cfg.streak.timezone);
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    emailVerified: Boolean(u.emailVerified),
    isDemo: u.isDemo,
    profile: {
      username: p.username,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      bio: p.bio,
      city: p.city ? { slug: p.city.slug, name: p.city.name } : null,
      interests: p.interests,
      onboarded: Boolean(p.onboardedAt),
      privacy: {
        visibility: p.visibility,
        shareActivity: p.shareActivity,
        allowFriendRequests: p.allowFriendRequests,
        personalizedRecs: p.personalizedRecs,
        locationEnabled: p.locationEnabled,
        notificationsEnabled: p.notificationsEnabled,
      },
    },
    level: { level: lp.level, totalXp: lp.totalXp, xpIntoLevel: lp.xpIntoLevel, xpToNext: lp.xpToNext, nextLevelXp: lp.nextLevelXp, ratio: lp.ratio, title: explorerTitle(lp.level) },
    streak: {
      current: u.streak ? displayStreak({ current: u.streak.current, longest: u.streak.longest, lastDate: u.streak.lastDate }, today, cfg.streak.graceDays) : 0,
      longest: u.streak?.longest ?? 0,
    },
    activeKin: ak && akEvo ? { id: ak.id, name: ak.species.name, stageName: akEvo.name, artworkKey: akEvo.artworkKey, level: ak.level, rarity: ak.species.rarity } : null,
    stats: { placesVisited, kinsCollected: kins, badges, rewardsRedeemed: redeemed, checkins, neighborhoods: hoods, followers, following },
    unreadNotifications: unread,
    businesses: u.staffOf.map((s) => s.business),
  };
}

export async function listBadges(userId: string) {
  const [badges, owned] = await Promise.all([db.badge.findMany({ orderBy: [{ tier: "asc" }, { name: "asc" }] }), db.userBadge.findMany({ where: { userId } })]);
  const { computeExplorerStats } = await import("./badge.service");
  const { badgeCriteriaSchema, badgeProgress } = await import("@/lib/game");
  const stats = await computeExplorerStats(db, userId);
  return badges.map((b) => {
    const o = owned.find((x) => x.badgeId === b.id);
    const c = badgeCriteriaSchema.safeParse(b.criteria);
    return { slug: b.slug, name: b.name, description: b.description, icon: b.icon, tier: b.tier, earnedAt: o?.earnedAt.toISOString() ?? null, progress: c.success ? badgeProgress(c.data, stats) : null };
  });
}

export async function recentActivity(userId: string, take = 20) {
  const rows = await db.xPTransaction.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take });
  return rows.map((r) => ({ id: r.id, amount: r.amount, reason: r.reason, source: r.source, createdAt: r.createdAt.toISOString() }));
}
