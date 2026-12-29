import "server-only";
import { z } from "zod";
import {
  advanceStreak,
  applyKinXp,
  computeAbilityBonus,
  computeCheckinXp,
  evaluateCheckin,
  isSpeciesObtainable,
  isValidCoordinate,
  kinAbilitySchema,
  kinLevelProgress,
  levelForXp,
  levelProgress,
  localDateKey,
  startOfLocalDay,
  sumXp,
  heartsNow,
  MAX_HEARTS,
  snackFor,
  type CheckinRejectCode,
  type GameConfig,
} from "@/lib/game";
import type { KinEvolution, KinSpecies, UserKin, XPSource } from "@prisma/client";
import { db, type Tx } from "../db";
import { AppError, Errors } from "../errors";
import { enforceRateLimit } from "../rate-limit";
import { verifyCheckinCode } from "../checkin-code";
import { getGameConfig } from "./config.service";
import { applyQuestEventInTx } from "./quest.service";
import { evaluateRewardUnlocksInTx } from "./reward.service";
import { evaluateBadgesInTx } from "./badge.service";
import { notify, type NewNotification } from "./notification.service";
import { audit } from "./audit";
import { trackMany, type AnalyticsEventName, type AnalyticsPayload } from "../adapters/analytics";
import { giveSnack } from "./care.service";
import { friendIds } from "./friend.service";
import { currentSeason } from "./season.service";
import type { CheckinResult, CheckinSuccess, KinGrowth } from "@/types/checkin";

export const checkinInputSchema = z
  .object({
    businessId: z.string().min(1).max(40),
    position: z
      .object({ lat: z.number(), lng: z.number(), accuracyM: z.number().min(0).max(100_000) })
      .refine(isValidCoordinate, "Invalid coordinates")
      .nullable()
      .default(null),
    code: z.string().trim().min(4).max(12).optional(),
    clientCapturedAt: z.string().datetime().optional(),
    clientRequestId: z.string().min(8).max(64).optional(),
  })
  .strict();
export type CheckinInput = z.infer<typeof checkinInputSchema>;

export type { CheckinSuccess, CheckinFailure, CheckinResult } from "@/types/checkin";

type LedgerAward = { source: XPSource; amount: number; reason: string };

const businessInclude = {
  locations: true,
  category: true,
  city: true,
  kinSpecies: { where: { isActive: true }, include: { evolutions: { orderBy: { stage: "asc" as const } } } },
  events: true,
} as const;

/**
 * Perform a check-in. Every decision is made here, on the server: location
 * validation, anti-cheat, XP, Kin progress, evolution, quests, rewards, badges.
 */
export async function performCheckin(userId: string, rawInput: CheckinInput, now = new Date()): Promise<CheckinResult> {
  const input = checkinInputSchema.parse(rawInput);
  const cfg = await getGameConfig();
  enforceRateLimit(`checkin:${userId}`, cfg.checkin.rateLimitPerMinute, 60_000);

  const business = await db.business.findUnique({ where: { id: input.businessId }, include: businessInclude });
  if (!business || business.status !== "VERIFIED" || !business.publishedAt) throw Errors.notFound("That place");
  if (!business.locations.length) throw new AppError("NO_LOCATION", "This place hasn't set up check-ins yet.", 409);

  const analytics: { name: AnalyticsEventName; payload: AnalyticsPayload }[] = [];
  const tz = cfg.streak.timezone;
  const dayStart = startOfLocalDay(now, tz);
  const today = localDateKey(now, tz);

  const result = await db.$transaction(
    async (tx): Promise<CheckinResult> => {
      // Serialise check-ins per user so concurrent submissions can't both pass the cooldown.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

      if (input.clientRequestId) {
        const prior = await tx.checkIn.findUnique({ where: { userId_clientRequestId: { userId, clientRequestId: input.clientRequestId } } });
        if (prior) return replayResult(tx, prior.id, userId);
      }

      const [lastHere, rewardedHereToday, lastAnywhere] = await Promise.all([
        tx.checkIn.findFirst({ where: { userId, businessId: business.id, status: "VERIFIED" }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
        tx.checkIn.count({ where: { userId, businessId: business.id, status: "VERIFIED", xpEarned: { gt: 0 }, createdAt: { gte: dayStart } } }),
        tx.checkIn.findFirst({ where: { userId, status: "VERIFIED", lat: { not: null } }, orderBy: { createdAt: "desc" }, select: { createdAt: true, lat: true, lng: true } }),
      ]);

      const qrValid = input.code ? verifyCheckinCode(input.code, business.checkinSecret, business.id, cfg.checkin.qrWindowSeconds, now.getTime()) : null;
      const decision = evaluateCheckin(
        {
          now,
          position: input.position,
          clientCapturedAt: input.clientCapturedAt ? new Date(input.clientCapturedAt) : null,
          qrValid,
          locations: business.locations.map((l) => ({ id: l.id, lat: l.lat, lng: l.lng, radiusM: l.radiusM })),
          lastHereAt: lastHere?.createdAt ?? null,
          rewardedHereToday,
          lastAnywhere: lastAnywhere?.lat != null && lastAnywhere.lng != null ? { at: lastAnywhere.createdAt, lat: lastAnywhere.lat, lng: lastAnywhere.lng } : null,
        },
        cfg.checkin,
      );

      const baseRecord = {
        userId,
        businessId: business.id,
        lat: input.position?.lat ?? null,
        lng: input.position?.lng ?? null,
        accuracyM: input.position?.accuracyM ?? null,
        clientCapturedAt: input.clientCapturedAt ? new Date(input.clientCapturedAt) : null,
        clientRequestId: input.clientRequestId ?? null,
        createdAt: now,
      };

      if (!decision.ok) {
        const rec = await tx.checkIn.create({
          data: { ...baseRecord, method: input.code ? "QR" : "GPS", status: decision.status, flags: decision.flags, rejectReason: decision.code, distanceM: decision.distanceM },
        });
        if (decision.status === "FLAGGED")
          await audit({ actorId: userId, action: "checkin.flagged", entityType: "CheckIn", entityId: rec.id, metadata: { code: decision.code, flags: decision.flags } }, tx);
        analytics.push({ name: "checkin_rejected", payload: { userId, businessId: business.id, properties: { code: decision.code } } });
        return { ok: false, code: decision.code, message: decision.message, status: decision.status, distanceM: decision.distanceM };
      }

      // ── Facts about this visit ──
      const [priorHere, priorCategory, priorToday, verifiedHereCount, user, streakRow, abilityToday, happyToday, season] = await Promise.all([
        tx.checkIn.count({ where: { userId, businessId: business.id, status: "VERIFIED" } }),
        tx.checkIn.count({ where: { userId, status: "VERIFIED", business: { categoryId: business.categoryId } } }),
        tx.checkIn.count({ where: { userId, status: "VERIFIED", xpEarned: { gt: 0 }, createdAt: { gte: dayStart } } }),
        tx.checkIn.count({ where: { businessId: business.id, status: "VERIFIED" } }),
        tx.user.findUniqueOrThrow({ where: { id: userId }, include: { activeKin: { include: { species: { include: { evolutions: { orderBy: { stage: "asc" } } } } } } } }),
        tx.streak.findUnique({ where: { userId } }),
        tx.xPTransaction.aggregate({ where: { userId, source: "KIN_ABILITY", createdAt: { gte: dayStart } }, _sum: { amount: true } }),
        tx.xPTransaction.count({ where: { userId, source: "KIN_CARE", createdAt: { gte: dayStart } } }),
        currentSeason(now, tx),
      ]);
      const isFirstVisit = priorHere === 0;
      const isHiddenGem = verifiedHereCount < cfg.checkin.hiddenGemThreshold;
      const flags = [...decision.flags, ...(isHiddenGem ? ["hidden_gem"] : [])];
      const notifications: NewNotification[] = [];

      // ── Streak & base XP ──
      let streak = { current: streakRow?.current ?? 0, advanced: false };
      let awards: LedgerAward[] = [];
      if (decision.xpEligible) {
        const s = advanceStreak({ current: streakRow?.current ?? 0, longest: streakRow?.longest ?? 0, lastDate: streakRow?.lastDate ?? null }, today, cfg.streak.graceDays);
        if (s.advanced) {
          await tx.streak.upsert({ where: { userId }, create: { userId, current: s.current, longest: s.longest, lastDate: s.lastDate }, update: { current: s.current, longest: s.longest, lastDate: s.lastDate } });
        }
        streak = { current: s.current, advanced: s.advanced };
        awards = computeCheckinXp(
          {
            businessName: business.name,
            categoryName: business.category.name,
            isFirstVisit,
            isNewCategory: priorCategory === 0,
            isFirstCheckinToday: priorToday === 0,
            streakReached: s.advanced ? s.current : null,
          },
          cfg.xp,
        );
      }

      // ── Kin: collect on first visit, progress on every XP-eligible visit ──
      const species = business.kinSpecies.find((k) => isSpeciesObtainable(k, now)) ?? null;
      let kinOut: KinGrowth | null = null;
      let collectedNewKin = false;
      let userKinId: string | null = null;
      if (species && species.evolutions.length) {
        let uk = await tx.userKin.findUnique({ where: { userId_speciesId: { userId, speciesId: species.id } } });
        if (!uk) {
          uk = await tx.userKin.create({ data: { userId, speciesId: species.id, obtainedAt: now, heartsAt: now } });
          collectedNewKin = true;
          notifications.push({ userId, type: "KIN_COLLECTED", title: `You found ${species.name}!`, body: `A new ${species.rarity.toLowerCase()} Kin joined your collection.`, href: `/kins/${uk.id}` });
          analytics.push({ name: "kin_collected", payload: { userId, businessId: business.id, properties: { speciesId: species.id, rarity: species.rarity } } });
        }
        userKinId = uk.id;
        const gained = decision.xpEligible ? (isFirstVisit ? cfg.kin.xpFirstVisit : cfg.kin.xpPerVisit) : 0;
        kinOut = await growKin(tx, { userId, uk, species, gained, collected: collectedNewKin, now, cfg, notifications, analytics, businessId: business.id });
        // First Kin ever becomes the active companion automatically.
        if (!user.activeKinId && collectedNewKin) await tx.user.update({ where: { id: userId }, data: { activeKinId: uk.id } });
      }
      // A buddy without a home of its own (from a quest or a season) grows wherever you take it.
      let buddyOut: KinGrowth | null = null;
      if (decision.xpEligible && user.activeKin && user.activeKin.species.businessId === null && user.activeKin.species.evolutions.length)
        buddyOut = await growKin(tx, { userId, uk: user.activeKin, species: user.activeKin.species, gained: cfg.kin.xpPerVisit, collected: false, now, cfg, notifications, analytics, businessId: business.id });

      // ── Active companion ability (bounded by per-check-in and daily caps) ──
      if (decision.xpEligible && user.activeKin) {
        const ability = kinAbilitySchema.safeParse(user.activeKin.species.ability);
        if (ability.success) {
          const bonus = computeAbilityBonus(
            ability.data,
            { baseXp: sumXp(awards), categorySlug: business.category.slug, isFirstVisit, collectedNewKin, stage: user.activeKin.stage, abilityXpToday: abilityToday._sum.amount ?? 0 },
            cfg.kin,
          );
          if (bonus > 0) awards.push({ source: "KIN_ABILITY", amount: bonus, reason: `${ability.data.name} · ${user.activeKin.species.name}` });
        }
      }

      // A buddy with all its hearts is good company. Once a day, and only ever a little.
      if (decision.xpEligible && user.activeKin && cfg.play.happyBuddyXp > 0 && happyToday === 0 && heartsNow(user.activeKin, now) === MAX_HEARTS)
        awards.push({ source: "KIN_CARE", amount: cfg.play.happyBuddyXp, reason: `${user.activeKin.species.name} is happy` });

      // Every rewarded visit comes with a snack from that kind of place.
      const snack = decision.xpEligible ? snackFor(business.category.slug) : null;
      if (snack) await giveSnack(tx, userId, snack);

      const xpFromVisit = sumXp(awards);
      const activeEvents = business.events.filter((e) => e.isActive && e.startsAt <= now && e.endsAt >= now);

      const checkIn = await tx.checkIn.create({
        data: {
          ...baseRecord,
          locationId: decision.locationId,
          userKinId,
          distanceM: decision.distanceM,
          method: decision.method,
          status: "VERIFIED",
          flags,
          xpEarned: xpFromVisit,
          kinXpEarned: kinOut?.xpGained ?? 0,
        },
      });
      for (const e of activeEvents) {
        await tx.eventParticipation.upsert({ where: { eventId_userId: { eventId: e.id, userId } }, create: { eventId: e.id, userId, checkedIn: true }, update: { checkedIn: true } });
      }

      // ── Quests → rewards → badges (each may add XP to the ledger) ──
      const quests = decision.xpEligible
        ? await applyQuestEventInTx(
            tx,
            userId,
            { kind: "checkin", businessId: business.id, category: business.category.slug, city: business.city.slug, isFirstVisit, isHiddenGem, collectedKin: collectedNewKin, xp: xpFromVisit, eventIds: activeEvents.map((e) => e.id), inSeason: Boolean(season && business.joinsSeason) },
            now,
            cfg,
          )
        : { completed: [], progressed: [] };
      const rewardsUnlocked = await evaluateRewardUnlocksInTx(tx, userId, now, { businessId: business.id });
      const badgesEarned = await evaluateBadgesInTx(tx, userId);
      for (const b of badgesEarned) if (b.xpReward > 0) awards.push({ source: "BADGE", amount: b.xpReward, reason: `Badge · ${b.name}` });

      // ── XP ledger + cached projection ──
      const ledger = awards.map((a) => ({
        userId,
        amount: a.amount,
        source: a.source,
        reason: a.reason,
        businessId: business.id,
        checkInId: checkIn.id,
        createdAt: now,
      }));
      if (ledger.length) await tx.xPTransaction.createMany({ data: ledger });
      const totalGained = sumXp(awards);
      // Added, not set: a friend's check-in can award XP to this same person at this same moment.
      const { totalXp } = await tx.user.update({ where: { id: userId }, data: { totalXp: { increment: totalGained } }, select: { totalXp: true } });
      const levelAfter = levelForXp(totalXp, cfg.levels);
      if (levelAfter !== user.level) await tx.user.update({ where: { id: userId }, data: { level: levelAfter } });
      if (levelAfter > user.level) notifications.push({ userId, type: "LEVEL_UP", title: `Level ${levelAfter}!`, body: "You leveled up as an explorer.", href: "/profile" });
      await notify(notifications, tx);

      analytics.push({ name: "checkin_completed", payload: { userId, businessId: business.id, properties: { method: decision.method, firstVisit: isFirstVisit, xp: totalGained } } });
      if (totalGained > 0) analytics.push({ name: "xp_earned", payload: { userId, businessId: business.id, properties: { amount: totalGained } } });
      for (const q of quests.completed) analytics.push({ name: "quest_completed", payload: { userId, properties: { questId: q.questId } } });
      for (const r of rewardsUnlocked) analytics.push({ name: "reward_unlocked", payload: { userId, businessId: business.id, properties: { rewardId: r.rewardId } } });

      const lp = levelProgress(totalXp, cfg.levels);
      return {
        ok: true,
        checkInId: checkIn.id,
        business: { id: business.id, name: business.name, slug: business.slug },
        method: decision.method,
        xpEligible: decision.xpEligible,
        isFirstVisit,
        awards: awards.map((a) => ({ source: a.source, amount: a.amount, reason: a.reason })),
        xpTotalGained: totalGained,
        user: { totalXp, levelBefore: user.level, levelAfter, ratio: lp.ratio, ratioBefore: levelProgress(user.totalXp, cfg.levels).ratio, xpToNext: lp.xpToNext },
        kin: kinOut,
        buddy: buddyOut,
        snack,
        together: null,
        streak,
        questsCompleted: quests.completed,
        questsProgressed: quests.progressed,
        rewardsUnlocked,
        badgesEarned,
      };
    },
    { timeout: 20_000, maxWait: 10_000 },
  );

  if (result.ok && !result.replayed && result.xpEligible) await shareWithFriends(userId, result, now, cfg);
  trackMany(analytics);
  return result;
}

type AnalyticsList = { name: AnalyticsEventName; payload: AnalyticsPayload }[];

/** Adds bond XP to one Kin and reports what changed, for the celebration and the notices. */
async function growKin(
  tx: Tx,
  o: { userId: string; uk: UserKin; species: KinSpecies & { evolutions: KinEvolution[] }; gained: number; collected: boolean; now: Date; cfg: GameConfig; notifications: NewNotification[]; analytics: AnalyticsList; businessId: string },
): Promise<KinGrowth> {
  const { userId, uk, species, now, cfg } = o;
  const stages = species.evolutions.map((e) => ({ stage: e.stage, minLevel: e.minLevel, name: e.name }));
  const p = applyKinXp({ xp: uk.xp, level: uk.level, stage: uk.stage }, o.gained, species.maxLevel, stages, cfg.kin);
  await tx.userKin.update({
    where: { id: uk.id },
    data: { xp: p.xpAfter, level: p.levelAfter, stage: p.stageAfter, visits: o.gained > 0 ? { increment: 1 } : undefined, lastInteractAt: now, ...(p.reachedMax ? { status: "MAXED", maxedAt: now } : {}) },
  });
  const evoAfter = species.evolutions.find((e) => e.stage === p.stageAfter) ?? species.evolutions[0]!;
  const evoBefore = species.evolutions.find((e) => e.stage === p.stageBefore) ?? species.evolutions[0]!;
  if (p.leveledUp) {
    // Only a Kin with a home has a reward waiting at the top.
    const body = !p.reachedMax ? "Keep visiting to grow your bond." : species.businessId ? "Max level! A reward is waiting." : "Max level! Fully grown.";
    o.notifications.push({ userId, type: "KIN_LEVEL_UP", title: `${species.name} reached level ${p.levelAfter}`, body, href: `/kins/${uk.id}` });
    o.analytics.push({ name: "kin_level_up", payload: { userId, businessId: o.businessId, properties: { speciesId: species.id, level: p.levelAfter } } });
  }
  if (p.evolved) {
    o.notifications.push({ userId, type: "KIN_EVOLVED", title: "Your Kin evolved!", body: `${evoBefore.name} became ${evoAfter.name}.`, href: `/kins/${uk.id}` });
    o.analytics.push({ name: "kin_evolved", payload: { userId, businessId: o.businessId, properties: { speciesId: species.id, stage: p.stageAfter } } });
  }
  return {
    userKinId: uk.id, speciesName: species.name, speciesSlug: species.slug, rarity: species.rarity, collected: o.collected, xpGained: p.applied,
    levelBefore: p.levelBefore, levelAfter: p.levelAfter, stageBefore: p.stageBefore, stageAfter: p.stageAfter, stageName: evoAfter.name,
    artworkKey: evoAfter.artworkKey, previousArtworkKey: evoBefore.artworkKey, evolved: p.evolved, reachedMax: p.reachedMax, maxLevel: species.maxLevel,
    ratio: kinLevelProgress(p.xpAfter, p.levelAfter, species.maxLevel, cfg.kin).ratio,
    ratioBefore: o.collected ? 0 : kinLevelProgress(p.xpBefore, p.levelBefore, species.maxLevel, cfg.kin).ratio,
  };
}

/**
 * Friends who check in at the same place within the hour each get a bonus, once a day. It runs after the visit is
 * saved, so two friends tapping at the same moment still find each other. The "together" mark on a check-in can
 * only be set once, whichever side gets there first, so nobody is paid twice.
 */
async function shareWithFriends(userId: string, result: CheckinSuccess, now: Date, cfg: GameConfig) {
  if (cfg.play.togetherXp <= 0) return;
  const friends = await friendIds(userId);
  if (!friends.length) return;
  const since = new Date(now.getTime() - cfg.play.togetherWindowMinutes * 60_000);
  const theirs = await db.checkIn.findMany({
    where: { userId: { in: friends }, businessId: result.business.id, status: "VERIFIED", xpEarned: { gt: 0 }, createdAt: { gte: since, lte: now } },
    orderBy: { createdAt: "desc" }, distinct: ["userId"], select: { id: true, userId: true, user: { select: { profile: { select: { displayName: true } } } } },
  });
  if (!theirs.length) return;
  const me = (await db.profile.findUnique({ where: { userId }, select: { displayName: true } }))?.displayName ?? "A friend";
  const names = theirs.map((c) => c.user.profile?.displayName ?? "a friend");
  await rewardTogether(userId, result.checkInId, names[0]!, result.business.id, now, cfg);
  for (const c of theirs) {
    const xp = await rewardTogether(c.userId, c.id, me, result.business.id, now, cfg);
    if (xp) await notify([{ userId: c.userId, type: "FRIEND_ACTIVITY", title: `${me} joined you at ${result.business.name}`, body: `You get ${xp} XP for going together.`, href: "/friends" }]);
  }
  // Read it back instead of assuming: the other side may have recorded this bonus a moment ago.
  const [bonus, user] = await Promise.all([
    db.xPTransaction.findFirst({ where: { checkInId: result.checkInId, userId, source: "TOGETHER" } }),
    db.user.findUniqueOrThrow({ where: { id: userId }, select: { totalXp: true } }),
  ]);
  result.together = { names, xp: bonus?.amount ?? 0 };
  if (!bonus) return;
  const lp = levelProgress(user.totalXp, cfg.levels);
  result.awards.push({ source: bonus.source, amount: bonus.amount, reason: bonus.reason });
  result.xpTotalGained += bonus.amount;
  result.user = { ...result.user, totalXp: user.totalXp, levelAfter: lp.level, ratio: lp.ratio, xpToNext: lp.xpToNext };
}

/** Marks one check-in as "together" and pays its owner, at most once a day. Returns the XP given. */
async function rewardTogether(userId: string, checkInId: string, friend: string, businessId: string, now: Date, cfg: GameConfig): Promise<number> {
  return db.$transaction(async (tx) => {
    const marked = await tx.checkIn.updateMany({ where: { id: checkInId, NOT: { flags: { has: "together" } } }, data: { flags: { push: "together" } } });
    if (marked.count !== 1) return 0;
    if (await tx.xPTransaction.count({ where: { userId, source: "TOGETHER", createdAt: { gte: startOfLocalDay(now, cfg.streak.timezone) } } })) return 0;
    const buddy = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { activeKin: { select: { species: { select: { ability: true } } } } } });
    const ability = kinAbilitySchema.safeParse(buddy.activeKin?.species.ability);
    const amount = Math.round(cfg.play.togetherXp * (ability.success && ability.data.type === "group_bonus" ? 1 + ability.data.percent / 100 : 1));
    await tx.xPTransaction.create({ data: { userId, amount, source: "TOGETHER", reason: `Together with ${friend}`, businessId, checkInId, createdAt: now } });
    const { totalXp, level } = await tx.user.update({ where: { id: userId }, data: { totalXp: { increment: amount } }, select: { totalXp: true, level: true } });
    const after = levelForXp(totalXp, cfg.levels);
    if (after > level) {
      await tx.user.update({ where: { id: userId }, data: { level: after } });
      await notify([{ userId, type: "LEVEL_UP", title: `Level ${after}!`, body: "You leveled up as an explorer.", href: "/profile" }], tx);
    }
    return amount;
  });
}

/** Rebuild a response for an idempotent retry of a check-in that already happened. */
async function replayResult(tx: Tx, checkInId: string, userId: string): Promise<CheckinResult> {
  const c = await tx.checkIn.findUniqueOrThrow({ where: { id: checkInId }, include: { business: true, xpTransactions: true } });
  if (c.status !== "VERIFIED") return { ok: false, code: (c.rejectReason as CheckinRejectCode) ?? "NO_PROOF", message: "This check-in could not be verified.", status: c.status, distanceM: c.distanceM };
  const cfg = await getGameConfig();
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  const lp = levelProgress(user.totalXp, cfg.levels);
  return {
    ok: true,
    replayed: true,
    checkInId: c.id,
    business: { id: c.business.id, name: c.business.name, slug: c.business.slug },
    method: c.method,
    xpEligible: c.xpEarned > 0,
    isFirstVisit: false,
    awards: c.xpTransactions.map((t) => ({ source: t.source, amount: t.amount, reason: t.reason })),
    xpTotalGained: c.xpTransactions.reduce((s, t) => s + t.amount, 0),
    user: { totalXp: user.totalXp, levelBefore: user.level, levelAfter: user.level, ratio: lp.ratio, ratioBefore: lp.ratio, xpToNext: lp.xpToNext },
    kin: null,
    buddy: null,
    snack: null,
    together: null,
    streak: { current: 0, advanced: false },
    questsCompleted: [],
    questsProgressed: [],
    rewardsUnlocked: [],
    badgesEarned: [],
  };
}
