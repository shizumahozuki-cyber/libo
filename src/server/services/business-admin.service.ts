import "server-only";
import { z } from "zod";
import { randomToken } from "../crypto";
import { db } from "../db";
import { AppError, Errors } from "../errors";
import { audit } from "./audit";
import { track } from "../adapters/analytics";
import { storage, MAX_UPLOAD_BYTES } from "../adapters/storage";
import { requireBusinessAccess, isStaffAdmin } from "../rbac";
import type { SessionUser } from "../auth/session";
import { rewardRequirementSchema, questRequirementsSchema, questRewardSchema, isValidCoordinate, localDateKey } from "@/lib/game";
import { buildWeekReport, weekRange } from "@/lib/report";
import { getTemplate, type KinTemplate } from "@/lib/kin-templates";
import { visitsToKinLevel } from "@/lib/game/kin";
import { currentCheckinCode, checkinQrPayload } from "../checkin-code";
import { getGameConfig } from "./config.service";
import { notify } from "./notification.service";
import QRCode from "qrcode";

const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

async function uniqueSlug(name: string) {
  const base = slugify(name) || "place";
  for (let i = 0; i < 20; i++) {
    const s = i === 0 ? base : `${base}-${i + 1}`;
    if (!(await db.business.findUnique({ where: { slug: s } }))) return s;
  }
  return `${base}-${randomToken(3).toLowerCase()}`;
}

/** Optional URL: "" clears it (null), omitted leaves it unchanged (undefined). */
const urlish = z.string().trim().max(200).url().or(z.literal("")).optional().transform((v) => (v === undefined ? undefined : v || null));

export const registerBusinessSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    legalName: z.string().trim().min(2).max(120),
    ownerName: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    phone: z.string().trim().min(7).max(20),
    categorySlug: z.string().max(40),
    citySlug: z.string().max(40),
    neighborhoodSlug: z.string().max(40).nullable().optional(),
    address: z.string().trim().min(5).max(200),
    lat: z.number(),
    lng: z.number(),
    website: urlish,
    description: z.string().trim().max(1000).optional(),
    tagline: z.string().trim().max(80).optional(),
    avgSpendCents: z.number().int().min(100).max(10_000_000).nullable().optional(),
    /** Set up in the same step, so a place is never live without something to collect. */
    kin: z.object({ templateKey: z.string().max(30), name: z.string().trim().min(2).max(24) }).strict().optional(),
    reward: z
      .object({
        title: z.string().trim().min(3).max(60),
        /** A number of visits, or "kin": when the place's Kin reaches its last form. */
        after: z.union([z.number().int().min(1).max(100), z.literal("kin")]),
        inventory: z.number().int().min(1).max(100_000).nullable(),
        costCents: z.number().int().min(0).max(10_000_000).nullable(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine((v) => v.reward?.after !== "kin" || v.kin, { message: "Choose a Kin first.", path: ["reward"] })
  .refine((v) => isValidCoordinate({ lat: v.lat, lng: v.lng }), { message: "Pick your location on the map.", path: ["lat"] });

export async function registerBusiness(user: SessionUser, input: z.infer<typeof registerBusinessSchema>) {
  const [category, city] = await Promise.all([db.category.findUnique({ where: { slug: input.categorySlug } }), db.city.findUnique({ where: { slug: input.citySlug } })]);
  if (!category || !city) throw Errors.invalid("Choose a valid category and city.");
  const hood = input.neighborhoodSlug ? await db.neighborhood.findUnique({ where: { cityId_slug: { cityId: city.id, slug: input.neighborhoodSlug } } }) : null;
  const template = input.kin ? getTemplate(input.kin.templateKey) : null;
  if (input.kin && !template) throw Errors.invalid("Choose a Kin template.");
  const business = await db.$transaction(async (tx) => {
    const b = await tx.business.create({
      data: {
        slug: await uniqueSlug(input.name),
        name: input.name,
        legalName: input.legalName,
        tagline: input.tagline ?? null,
        description: input.description || defaultDescription(input.name, city.name),
        avgSpendCents: input.avgSpendCents ?? null,
        status: "PENDING",
        ownerId: user.id,
        categoryId: category.id,
        cityId: city.id,
        neighborhoodId: hood?.id ?? null,
        phone: input.phone,
        email: input.email,
        website: input.website ?? null,
        checkinSecret: randomToken(24),
        socialLinks: { ownerName: input.ownerName },
        locations: { create: { address: input.address, lat: input.lat, lng: input.lng, isPrimary: true } },
        staff: { create: { userId: user.id, role: "OWNER" } },
      },
    });
    const species = template
      ? await tx.kinSpecies.create({ data: newKinData(b, template, { name: input.kin!.name, personality: template.personality, lore: `Lives at ${b.name} and greets every explorer who walks in.` }) })
      : null;
    if (input.reward) {
      const kinReward = input.reward.after === "kin";
      const visits = kinReward ? visitsToKinLevel(species!.maxLevel) : (input.reward.after as number);
      await tx.reward.create({
        data: {
          businessId: b.id,
          kinSpeciesId: kinReward ? species!.id : null,
          resetsKin: kinReward,
          title: input.reward.title,
          description: kinReward ? `Raise ${species!.name} to its last form at ${b.name}. That takes about ${visits} visits.` : `Yours after ${visits} visit${visits === 1 ? "" : "s"} to ${b.name}.`,
          terms: "One each time you earn it. Show the code at the counter.",
          requirement: kinReward ? { type: "kin_level", level: species!.maxLevel } : { type: "visits", count: visits },
          inventory: input.reward.inventory,
          costCents: input.reward.costCents,
          validityDays: 30,
        },
      });
    }
    if (user.role === "USER") await tx.user.update({ where: { id: user.id }, data: { role: "BUSINESS_OWNER" } });
    await audit({ actorId: user.id, action: "business.registered", entityType: "Business", entityId: b.id }, tx);
    return b;
  });
  track("business_created", { userId: user.id, businessId: business.id });
  return business;
}

const defaultDescription = (name: string, town: string) => `${name} is on LIBO in ${town}. Drop by, check in and see who lives here.`;

/** A new Kin built from one of LIBO's ready-made characters. Rarity is always decided by LIBO. */
function newKinData(b: { id: string; slug: string; name: string; categoryId: string }, t: KinTemplate, own: { name: string; personality: string; lore: string }) {
  return {
    slug: `${slugify(own.name)}-${b.slug}`.slice(0, 60),
    title: `${b.name}'s Kin`,
    rarity: "COMMON" as const,
    categoryId: b.categoryId,
    businessId: b.id,
    ability: t.ability,
    maxLevel: 10,
    templateKey: t.key,
    evolutions: { create: t.stages.map((s, i) => ({ stage: i + 1, name: s.name, minLevel: s.minLevel, description: s.description, artworkKey: `${t.art}-${i + 1}` })) },
    ...own,
  };
}

export const updateBusinessSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    tagline: z.string().trim().max(80).nullable().optional(),
    description: z.string().trim().min(20).max(1000).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    website: urlish,
    email: z.string().trim().email().nullable().optional(),
    socialLinks: z.record(z.enum(["instagram", "facebook", "tiktok", "ownerName"]), z.string().max(120)).optional(),
    tags: z.array(z.string().trim().min(1).max(24)).max(12).optional(),
    cuisine: z.array(z.string().trim().min(1).max(24)).max(8).optional(),
    priceLevel: z.number().int().min(1).max(4).optional(),
    avgSpendCents: z.number().int().min(100).max(10_000_000).nullable().optional(),
    hours: z.array(z.object({ dayOfWeek: z.number().int().min(0).max(6), openMin: z.number().int().min(0).max(1440), closeMin: z.number().int().min(1).max(2880) }).refine((h) => h.closeMin > h.openMin, "Closing time must be after opening time")).max(14).optional(),
    joinsSeason: z.boolean().optional(),
    publish: z.boolean().optional(),
  })
  .strict();

export async function updateBusiness(user: SessionUser, businessId: string, input: z.infer<typeof updateBusinessSchema>) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  const b = await db.business.findUniqueOrThrow({ where: { id: businessId } });
  const { hours, publish, ...fields } = input;
  if (publish && b.status !== "VERIFIED") throw new AppError("NOT_VERIFIED", "We're still checking your place. You can go live after that.", 409);
  await db.$transaction(async (tx) => {
    await tx.business.update({
      where: { id: businessId },
      data: { ...fields, website: input.website === undefined ? undefined : input.website, ...(publish === undefined ? {} : { publishedAt: publish ? (b.publishedAt ?? new Date()) : null }) },
    });
    if (hours) {
      await tx.businessHours.deleteMany({ where: { businessId } });
      await tx.businessHours.createMany({ data: hours.map((h) => ({ ...h, businessId })) });
    }
    await audit({ actorId: user.id, action: "business.updated", entityType: "Business", entityId: businessId, metadata: { fields: Object.keys(input) } }, tx);
  });
}

export const MEDIA_KINDS = ["COVER", "LOGO", "GALLERY", "INTERIOR", "EXTERIOR", "MENU"] as const;

export async function addBusinessMedia(user: SessionUser, businessId: string, file: File, kind: (typeof MEDIA_KINDS)[number], alt: string) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  if (file.size > MAX_UPLOAD_BYTES) throw Errors.invalid("Images must be 8 MB or smaller.");
  if (!file.type.startsWith("image/")) throw Errors.invalid("Please upload an image file.");
  // INTEGRATION REQUIRED: video and 360° panorama uploads need a transcoding/tiling pipeline.
  let stored;
  try {
    stored = await storage.putImage(Buffer.from(await file.arrayBuffer()), { folder: `biz-${businessId.slice(-8).toLowerCase()}` });
  } catch {
    throw Errors.invalid("We couldn't read that image. Try a JPG, PNG or WebP.");
  }
  if (kind === "COVER" || kind === "LOGO") await db.businessMedia.deleteMany({ where: { businessId, kind } });
  const count = await db.businessMedia.count({ where: { businessId, kind } });
  return db.businessMedia.create({ data: { businessId, kind, url: stored.url, thumbnailUrl: stored.thumbnailUrl, width: stored.width, height: stored.height, alt: alt.slice(0, 120) || kind.toLowerCase(), sortOrder: count } });
}

export async function deleteBusinessMedia(user: SessionUser, businessId: string, mediaId: string) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  await db.businessMedia.deleteMany({ where: { id: mediaId, businessId } });
}

// ─── Kin ───────────────────────────────────────────────────────────────────

export const setKinSchema = z.object({ templateKey: z.string().max(30), name: z.string().trim().min(2).max(24), personality: z.string().trim().min(10).max(200), lore: z.string().trim().min(10).max(500) }).strict();

/** Adopt a predefined Kin template. Rarity is controlled by LIBO (admins), not the business. */
export async function setBusinessKin(user: SessionUser, businessId: string, input: z.infer<typeof setKinSchema>) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  const t = getTemplate(input.templateKey);
  if (!t) throw Errors.invalid("Choose a Kin template.");
  const business = await db.business.findUniqueOrThrow({ where: { id: businessId }, include: { kinSpecies: true } });
  const existing = business.kinSpecies[0];
  const stages = t.stages.map((s, i) => ({ stage: i + 1, name: s.name, minLevel: s.minLevel, description: s.description, artworkKey: `${t.art}-${i + 1}` }));
  return db.$transaction(async (tx) => {
    if (existing) {
      const owners = await tx.userKin.count({ where: { speciesId: existing.id } });
      if (owners > 0 && existing.templateKey !== t.key) throw new AppError("KIN_LOCKED", "People are already raising your Kin, so it stays this kind. You can still rename it.", 409);
      await tx.kinEvolution.deleteMany({ where: { speciesId: existing.id } });
      return tx.kinSpecies.update({
        where: { id: existing.id },
        data: { name: input.name, personality: input.personality, lore: input.lore, ability: t.ability, templateKey: t.key, evolutions: { create: stages } },
      });
    }
    return tx.kinSpecies.create({ data: newKinData(business, t, { name: input.name, personality: input.personality, lore: input.lore }) });
  });
}

// ─── Rewards ───────────────────────────────────────────────────────────────

export const createRewardSchema = z
  .object({
    title: z.string().trim().min(3).max(60),
    description: z.string().trim().min(5).max(300),
    terms: z.string().trim().min(5).max(500),
    requirement: rewardRequirementSchema,
    inventory: z.number().int().min(1).max(100_000).nullable(),
    validityDays: z.number().int().min(1).max(365).nullable(),
    expiresAt: z.string().datetime().nullable(),
    imageUrl: z.string().max(300).nullable().optional(),
    costCents: z.number().int().min(0).max(10_000_000).nullable().optional(),
  })
  .strict();

export async function createReward(user: SessionUser, businessId: string, input: z.infer<typeof createRewardSchema>) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  const species = await db.kinSpecies.findFirst({ where: { businessId, isActive: true } });
  const isKinReward = input.requirement.type === "kin_level";
  if (isKinReward && !species) throw Errors.invalid("Choose your Kin first.");
  if (isKinReward && input.requirement.type === "kin_level" && species && input.requirement.level > species.maxLevel)
    throw Errors.invalid(`Your Kin's max level is ${species.maxLevel}.`);
  const r = await db.reward.create({
    data: {
      businessId,
      kinSpeciesId: isKinReward ? species!.id : null,
      resetsKin: isKinReward && input.requirement.type === "kin_level" && input.requirement.level >= (species?.maxLevel ?? 10),
      title: input.title,
      description: input.description,
      terms: input.terms,
      requirement: input.requirement,
      inventory: input.inventory,
      validityDays: input.validityDays,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      imageUrl: input.imageUrl ?? null,
      costCents: input.costCents ?? null,
    },
  });
  await audit({ actorId: user.id, action: "reward.created", entityType: "Reward", entityId: r.id, metadata: { businessId } });
  return r;
}

export async function setRewardActive(user: SessionUser, businessId: string, rewardId: string, isActive: boolean) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  const res = await db.reward.updateMany({ where: { id: rewardId, businessId }, data: { isActive } });
  if (!res.count) throw Errors.notFound("That reward");
  await audit({ actorId: user.id, action: isActive ? "reward.activated" : "reward.paused", entityType: "Reward", entityId: rewardId });
}

// ─── Quests & events ───────────────────────────────────────────────────────

export const createQuestSchema = z
  .object({
    title: z.string().trim().min(3).max(60),
    description: z.string().trim().min(5).max(300),
    visits: z.number().int().min(1).max(30),
    rewardXp: z.number().int().min(0).max(1000),
    rewardId: z.string().nullable().optional(),
    endsAt: z.string().datetime().nullable(),
  })
  .strict();

/** Business quests are visit-based in the MVP ("Visit us 3 times this month"). */
export async function createBusinessQuest(user: SessionUser, businessId: string, input: z.infer<typeof createQuestSchema>) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  if (input.rewardId && !(await db.reward.findFirst({ where: { id: input.rewardId, businessId } }))) throw Errors.invalid("That reward doesn't belong to your business.");
  const requirements = questRequirementsSchema.parse([{ type: "visit_business", businessId, count: input.visits, label: `Visit ${input.visits} time${input.visits > 1 ? "s" : ""}` }]);
  const reward = questRewardSchema.parse({ xp: input.rewardXp, rewardId: input.rewardId ?? undefined });
  return db.quest.create({
    data: { slug: `${slugify(input.title)}-${randomToken(3).toLowerCase()}`, title: input.title, description: input.description, type: "BUSINESS", businessId, requirements, reward, endsAt: input.endsAt ? new Date(input.endsAt) : null },
  });
}

export const createEventSchema = z
  .object({
    name: z.string().trim().min(3).max(80),
    description: z.string().trim().min(10).max(600),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    capacity: z.number().int().min(1).max(100_000).nullable(),
    rewardId: z.string().nullable().optional(),
  })
  .strict()
  .refine((e) => new Date(e.endsAt) > new Date(e.startsAt), { message: "The event must end after it starts.", path: ["endsAt"] });

export async function createEvent(user: SessionUser, businessId: string, input: z.infer<typeof createEventSchema>) {
  await requireBusinessAccess(user, businessId, "MANAGER");
  const loc = await db.businessLocation.findFirst({ where: { businessId, isPrimary: true } });
  if (!loc) throw Errors.invalid("Add a location first.");
  const species = await db.kinSpecies.findFirst({ where: { businessId } });
  return db.event.create({
    data: { businessId, name: input.name, description: input.description, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt), capacity: input.capacity, rewardId: input.rewardId ?? null, kinSpeciesId: species?.id ?? null, address: loc.address, lat: loc.lat, lng: loc.lng },
  });
}

// ─── Check-in code & dashboard ─────────────────────────────────────────────

export async function getCheckinCode(user: SessionUser, businessId: string) {
  await requireBusinessAccess(user, businessId, "STAFF");
  const cfg = await getGameConfig();
  const b = await db.business.findUniqueOrThrow({ where: { id: businessId }, select: { checkinSecret: true, slug: true, name: true } });
  const { code, expiresAt } = currentCheckinCode(b.checkinSecret, businessId, cfg.checkin.qrWindowSeconds);
  const qrSvg = await QRCode.toString(checkinQrPayload(b.slug, code), { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } });
  return { code, expiresAt: new Date(expiresAt).toISOString(), qrSvg, name: b.name };
}

export async function getManagedBusinesses(user: SessionUser) {
  const where = isStaffAdmin(user) ? {} : { staff: { some: { userId: user.id } } };
  return db.business.findMany({ where, select: { id: true, slug: true, name: true, status: true, publishedAt: true }, orderBy: { createdAt: "asc" } });
}

export async function getBusinessForEditing(user: SessionUser, businessId: string) {
  await requireBusinessAccess(user, businessId, "STAFF");
  return db.business.findUniqueOrThrow({
    where: { id: businessId },
    include: {
      category: true,
      city: true,
      neighborhood: true,
      locations: true,
      hours: { orderBy: { dayOfWeek: "asc" } },
      media: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] },
      kinSpecies: { include: { evolutions: { orderBy: { stage: "asc" } }, _count: { select: { userKins: true } } } },
      rewards: { orderBy: { createdAt: "desc" } },
      quests: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { startsAt: "desc" }, include: { _count: { select: { participations: true } } } },
    },
  });
}

/** Daily-bucketed analytics for the business dashboard. Small-business friendly: counts, not cohorts. */
export async function getBusinessAnalytics(user: SessionUser, businessId: string, days = 30, now = new Date()) {
  await requireBusinessAccess(user, businessId, "STAFF");
  const since = new Date(now.getTime() - days * 86_400_000);
  const [events, checkins, ledger, questsDone, participations, species] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["name"], where: { businessId, createdAt: { gte: since } }, _count: { _all: true } }),
    db.checkIn.findMany({ where: { businessId, status: "VERIFIED", createdAt: { gte: since } }, select: { userId: true, createdAt: true } }),
    db.rewardLedgerEntry.groupBy({ by: ["action"], where: { reward: { businessId }, createdAt: { gte: since } }, _count: { _all: true } }),
    db.questProgress.count({ where: { quest: { businessId }, status: { in: ["COMPLETED", "CLAIMED"] }, completedAt: { gte: since } } }),
    db.eventParticipation.count({ where: { event: { businessId }, createdAt: { gte: since } } }),
    db.kinSpecies.findFirst({ where: { businessId }, select: { id: true, _count: { select: { userKins: true } } } }),
  ]);
  const ev = (n: string) => events.find((e) => e.name === n)?._count._all ?? 0;
  const lg = (a: string) => ledger.find((e) => e.action === a)?._count._all ?? 0;

  const visitsByUser = new Map<string, number>();
  for (const c of checkins) visitsByUser.set(c.userId, (visitsByUser.get(c.userId) ?? 0) + 1);
  const allTimeFirst = await db.checkIn.groupBy({ by: ["userId"], where: { businessId, status: "VERIFIED", userId: { in: [...visitsByUser.keys()] } }, _min: { createdAt: true } });
  const discoveries = allTimeFirst.filter((r) => r._min.createdAt && r._min.createdAt >= since).length;

  const tz = (await getGameConfig()).streak.timezone;
  const firstDays = allTimeFirst.map((r) => r._min.createdAt && localDateKey(r._min.createdAt, tz));
  const series: { date: string; checkins: number; fresh: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86_400_000);
    // Philippine days, not UTC ones: a 7 AM coffee belongs to today.
    const key = localDateKey(d, tz);
    series.push({ date: key, checkins: checkins.filter((c) => localDateKey(c.createdAt, tz) === key).length, fresh: firstDays.filter((first) => first === key).length });
  }
  const kinInteractions = species ? await db.analyticsEvent.count({ where: { businessId, name: { in: ["kin_level_up", "kin_evolved", "kin_collected"] }, createdAt: { gte: since } } }) : 0;

  return {
    days,
    totals: {
      profileViews: ev("business_viewed"),
      mapImpressions: ev("map_impression"),
      discoveries,
      checkins: checkins.length,
      uniqueVisitors: visitsByUser.size,
      repeatVisitors: [...visitsByUser.values()].filter((n) => n > 1).length,
      kinInteractions,
      kinCollectors: species?._count.userKins ?? 0,
      rewardsUnlocked: lg("UNLOCKED"),
      rewardsRedeemed: lg("REDEEMED"),
      questsCompleted: questsDone,
      eventParticipation: participations,
    },
    series,
  };
}

/** "Your week" for the owner, plus how close people are to finishing the place's Kin. */
export async function getWeekReport(user: SessionUser, businessId: string, weeksAgo = 0, now = new Date()) {
  await requireBusinessAccess(user, businessId, "STAFF");
  const tz = (await getGameConfig()).streak.timezone;
  const r = weekRange(now, tz, weeksAgo);
  const week = { gte: new Date(r.start), lt: new Date(r.until) };
  const [rows, refused, used, seen, hours, species] = await Promise.all([
    db.checkIn.findMany({ where: { businessId, status: "VERIFIED", createdAt: { gte: new Date(r.weekBefore), lt: new Date(r.until) } }, select: { userId: true, createdAt: true, flags: true } }),
    db.checkIn.findMany({ where: { businessId, status: { in: ["REJECTED", "FLAGGED"] }, createdAt: week }, select: { rejectReason: true, createdAt: true } }),
    db.rewardRedemption.findMany({ where: { businessId, status: "REDEEMED", verifiedAt: week }, select: { verifiedAt: true, reward: { select: { title: true, costCents: true } } } }),
    db.analyticsEvent.groupBy({ by: ["name"], where: { businessId, name: { in: ["map_impression", "business_viewed"] }, createdAt: week }, _count: { _all: true } }),
    db.businessHours.findMany({ where: { businessId }, select: { dayOfWeek: true } }),
    db.kinSpecies.findFirst({ where: { businessId, isActive: true }, include: { evolutions: { orderBy: { stage: "desc" }, take: 1 }, userKins: { select: { level: true } } } }),
  ]);
  const people = [...new Set(rows.map((v) => v.userId))];
  const first = await db.checkIn.groupBy({ by: ["userId"], where: { businessId, status: "VERIFIED", userId: { in: people } }, _min: { createdAt: true } });
  const count = (n: string) => seen.find((s) => s.name === n)?._count._all ?? 0;
  return {
    report: buildWeekReport({
      now, timeZone: tz, weeksAgo,
      visits: rows.map((v) => ({ userId: v.userId, at: v.createdAt, together: v.flags.includes("together") })),
      firstVisit: new Map(first.map((f) => [f.userId, f._min.createdAt!])),
      refused: refused.map((x) => ({ reason: x.rejectReason, at: x.createdAt })),
      rewardsUsed: used.map((x) => ({ title: x.reward.title, costCents: x.reward.costCents, at: x.verifiedAt! })),
      seen: { map: count("map_impression"), opened: count("business_viewed") },
      openDays: [...new Set(hours.map((h) => h.dayOfWeek))],
    }),
    kin: species
      ? { name: species.name, artworkKey: species.evolutions[0]?.artworkKey ?? null, raising: species.userKins.length, almost: species.userKins.filter((k) => k.level === species.maxLevel - 1).length }
      : null,
  };
}

export async function recentRedemptions(user: SessionUser, businessId: string) {
  await requireBusinessAccess(user, businessId, "STAFF");
  const rows = await db.rewardRedemption.findMany({
    where: { businessId, status: "REDEEMED" },
    orderBy: { verifiedAt: "desc" },
    take: 20,
    include: { reward: { select: { title: true } }, user: { select: { profile: { select: { displayName: true } } } } },
  });
  return rows.map((r) => ({ id: r.id, reward: r.reward.title, explorer: r.user.profile?.displayName ?? "Explorer", at: r.verifiedAt?.toISOString() ?? r.createdAt.toISOString() }));
}

// ─── Admin ─────────────────────────────────────────────────────────────────

export const setStatusSchema = z.object({ status: z.enum(["VERIFIED", "REJECTED", "SUSPENDED", "PENDING"]), reason: z.string().trim().max(300).optional() }).strict();

export async function setBusinessStatus(admin: SessionUser, businessId: string, input: z.infer<typeof setStatusSchema>) {
  const b = await db.business.findUnique({ where: { id: businessId } });
  if (!b) throw Errors.notFound("That business");
  await db.$transaction(async (tx) => {
    await tx.business.update({
      where: { id: businessId },
      data: { status: input.status, statusReason: input.reason ?? null, verifiedAt: input.status === "VERIFIED" ? new Date() : b.verifiedAt, ...(input.status === "SUSPENDED" || input.status === "REJECTED" ? { publishedAt: null } : {}) },
    });
    await audit({ actorId: admin.id, action: `business.status.${input.status.toLowerCase()}`, entityType: "Business", entityId: businessId, metadata: { reason: input.reason ?? null } }, tx);
    await notify([{ userId: b.ownerId, type: "BUSINESS_STATUS", title: `${b.name}: ${input.status.toLowerCase()}`, body: input.reason ?? (input.status === "VERIFIED" ? "You're verified! Publish your profile to appear on the map." : "Check your dashboard for details."), href: "/business" }], tx);
  });
  if (input.status === "VERIFIED") track("business_verified", { userId: admin.id, businessId });
}
