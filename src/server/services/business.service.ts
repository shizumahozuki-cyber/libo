import "server-only";
import type { Prisma } from "@prisma/client";
import { boundingBox, haversineM, isOpenAt, kinAbilitySchema, kinLevelProgress, describeRequirementShort, rewardRequirementSchema, isRewardAvailable, questRewardSchema, RARITY_ORDER, type LatLng } from "@/lib/game";
import type { BusinessDetailDTO, BusinessSummaryDTO, EventDTO, KinSpeciesDTO, RewardDTO } from "@/types/dto";
import { db } from "../db";
import { Errors } from "../errors";
import { getGameConfig } from "./config.service";
import { currentSeason } from "./season.service";

const NEW_DAYS = 30;
const TZ = "Asia/Manila";

export const summaryInclude = {
  category: true,
  city: true,
  neighborhood: true,
  locations: { where: { isPrimary: true }, take: 1 },
  media: { where: { kind: { in: ["COVER", "LOGO"] } }, orderBy: { sortOrder: "asc" } },
  hours: true,
  kinSpecies: { where: { isActive: true }, include: { evolutions: { orderBy: { stage: "asc" } } }, take: 1 },
  rewards: { where: { isActive: true } },
  quests: { where: { isActive: true }, select: { id: true, endsAt: true } },
  events: { where: { isActive: true }, select: { id: true, endsAt: true, startsAt: true } },
  _count: { select: { reviews: true, checkIns: { where: { status: "VERIFIED" } } } },
} satisfies Prisma.BusinessInclude;

type BusinessWithSummary = Prisma.BusinessGetPayload<{ include: typeof summaryInclude }>;

export const publishedWhere = (): Prisma.BusinessWhereInput => ({ status: "VERIFIED", publishedAt: { not: null } });

async function ratingsFor(ids: string[]) {
  if (!ids.length) return new Map<string, number>();
  const rows = await db.review.groupBy({ by: ["businessId"], where: { businessId: { in: ids }, hidden: false }, _avg: { rating: true } });
  return new Map(rows.map((r) => [r.businessId, Math.round((r._avg.rating ?? 0) * 10) / 10]));
}

async function visitedSet(userId: string | null, ids: string[]) {
  if (!userId || !ids.length) return new Set<string>();
  const rows = await db.checkIn.findMany({ where: { userId, businessId: { in: ids }, status: "VERIFIED" }, distinct: ["businessId"], select: { businessId: true } });
  return new Set(rows.map((r) => r.businessId));
}

export async function toSummaries(rows: BusinessWithSummary[], opts: { userId: string | null; origin: LatLng | null; now?: Date }): Promise<BusinessSummaryDTO[]> {
  const now = opts.now ?? new Date();
  const cfg = await getGameConfig();
  const ids = rows.map((r) => r.id);
  const [ratings, visited, season] = await Promise.all([ratingsFor(ids), visitedSet(opts.userId, ids), currentSeason(now)]);
  return rows.map((b) => {
    const loc = b.locations[0];
    const cover = b.media.find((m) => m.kind === "COVER");
    const kin = b.kinSpecies[0];
    const firstEvo = kin?.evolutions[0];
    const reward = b.rewards.find((r) => isRewardAvailable(r, now));
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      tagline: b.tagline,
      category: { slug: b.category.slug, name: b.category.name, icon: b.category.icon, color: b.category.color },
      neighborhood: b.neighborhood?.name ?? null,
      city: b.city.name,
      lat: loc?.lat ?? b.city.lat,
      lng: loc?.lng ?? b.city.lng,
      distanceM: opts.origin && loc ? Math.round(haversineM(opts.origin, loc)) : null,
      rating: ratings.get(b.id) ?? null,
      reviewCount: b._count.reviews,
      coverUrl: cover?.url ?? null,
      thumbUrl: cover?.thumbnailUrl ?? cover?.url ?? null,
      priceLevel: b.priceLevel,
      kin: kin && firstEvo ? { slug: kin.slug, name: kin.name, rarity: kin.rarity, artworkKey: firstEvo.artworkKey } : null,
      rewardTitle: reward?.title ?? null,
      hasQuest: b.quests.some((q) => !q.endsAt || q.endsAt > now),
      hasEvent: b.events.some((e) => e.endsAt > now),
      isNew: Boolean(b.publishedAt && now.getTime() - b.publishedAt.getTime() < NEW_DAYS * 86_400_000),
      isHiddenGem: b._count.checkIns < cfg.checkin.hiddenGemThreshold,
      isOpenNow: isOpenAt(b.hours, now, TZ),
      visited: visited.has(b.id),
      inSeason: Boolean(season && b.joinsSeason),
    };
  });
}

export interface NearbyFilters {
  categories?: string[];
  openNow?: boolean;
  rewards?: boolean;
  quests?: boolean;
  isNew?: boolean;
  rareKins?: boolean;
}

export function applyFilters(list: BusinessSummaryDTO[], f: NearbyFilters) {
  return list.filter(
    (b) =>
      (!f.categories?.length || f.categories.includes(b.category.slug)) &&
      (!f.openNow || b.isOpenNow) &&
      (!f.rewards || b.rewardTitle) &&
      (!f.quests || b.hasQuest) &&
      (!f.isNew || b.isNew) &&
      (!f.rareKins || (b.kin && RARITY_ORDER[b.kin.rarity] >= RARITY_ORDER.RARE)),
  );
}

export async function findNearby(origin: LatLng, radiusM: number, filters: NearbyFilters, userId: string | null) {
  const box = boundingBox(origin, radiusM);
  const rows = await db.business.findMany({
    where: { ...publishedWhere(), locations: { some: { lat: { gte: box.minLat, lte: box.maxLat }, lng: { gte: box.minLng, lte: box.maxLng } } } },
    include: summaryInclude,
    take: 300,
  });
  const list = await toSummaries(rows, { userId, origin });
  return applyFilters(list, filters)
    .filter((b) => (b.distanceM ?? 0) <= radiusM)
    .sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
}

// ─── Detail ────────────────────────────────────────────────────────────────

export function toSpeciesDTO(s: Prisma.KinSpeciesGetPayload<{ include: { evolutions: true; business: { select: { id: true; slug: true; name: true } }; category: true } }>): KinSpeciesDTO {
  const ability = kinAbilitySchema.safeParse(s.ability);
  return {
    id: s.id,
    slug: s.slug,
    name: s.name,
    title: s.title,
    rarity: s.rarity,
    personality: s.personality,
    lore: s.lore,
    maxLevel: s.maxLevel,
    ability: ability.success
      ? { name: ability.data.name, description: ability.data.description, comingSoon: false }
      : { name: "Mystery", description: "This Kin's ability is still being discovered.", comingSoon: true },
    evolutions: [...s.evolutions].sort((a, b) => a.stage - b.stage).map((e) => ({ stage: e.stage, name: e.name, minLevel: e.minLevel, artworkKey: e.artworkKey, description: e.description })),
    business: s.business,
    category: s.category?.name ?? null,
  };
}

export function toRewardDTO(r: Prisma.RewardGetPayload<{ include: { business: { select: { id: true; slug: true; name: true } }; kinSpecies: { select: { slug: true; name: true } } } }>): RewardDTO {
  const req = rewardRequirementSchema.safeParse(r.requirement);
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    terms: r.terms,
    requirement: req.success ? describeRequirementShort(req.data) : "Special reward",
    imageUrl: r.imageUrl,
    expiresAt: r.expiresAt?.toISOString() ?? null,
    remaining: r.inventory === null ? null : Math.max(0, r.inventory - r.redeemedCount),
    business: r.business,
    kin: r.kinSpecies,
    resetsKin: r.resetsKin,
  };
}

export function toEventDTO(e: Prisma.EventGetPayload<{ include: { business: { select: { slug: true; name: true } }; _count: { select: { participations: true } } } }>): EventDTO {
  return {
    id: e.id,
    name: e.name,
    description: e.description,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    address: e.address,
    lat: e.lat,
    lng: e.lng,
    imageUrl: e.imageUrl,
    capacity: e.capacity,
    going: e._count.participations,
    business: e.business,
  };
}

export async function getBusinessDetail(slugOrId: string, userId: string | null, origin: LatLng | null): Promise<BusinessDetailDTO> {
  const now = new Date();
  const b = await db.business.findFirst({
    where: { ...publishedWhere(), OR: [{ slug: slugOrId }, { id: slugOrId }] },
    include: {
      ...summaryInclude,
      media: { orderBy: [{ kind: "asc" }, { sortOrder: "asc" }] },
      locations: true,
      menuItems: { orderBy: [{ section: "asc" }, { sortOrder: "asc" }] },
      kinSpecies: { where: { isActive: true }, include: { evolutions: true, business: { select: { id: true, slug: true, name: true } }, category: true }, take: 1 },
      rewards: { where: { isActive: true }, include: { business: { select: { id: true, slug: true, name: true } }, kinSpecies: { select: { slug: true, name: true } } } },
      quests: { where: { isActive: true } },
      events: { where: { isActive: true, endsAt: { gte: now } }, orderBy: { startsAt: "asc" }, include: { business: { select: { slug: true, name: true } }, _count: { select: { participations: true } } } },
      reviews: { where: { hidden: false }, orderBy: { createdAt: "desc" }, take: 10, include: { user: { select: { profile: { select: { displayName: true } } } } } },
    },
  });
  if (!b) throw Errors.notFound("That place");
  const [summary] = await toSummaries([b as unknown as BusinessWithSummary], { userId, origin, now });
  const cfg = await getGameConfig();
  const primary = b.locations.find((l) => l.isPrimary) ?? b.locations[0];
  const species = b.kinSpecies[0];

  let me: BusinessDetailDTO["me"] = null;
  if (userId) {
    const [visits, last, saved, uk, user] = await Promise.all([
      db.checkIn.count({ where: { userId, businessId: b.id, status: "VERIFIED" } }),
      db.checkIn.findFirst({ where: { userId, businessId: b.id, status: "VERIFIED" }, orderBy: { createdAt: "desc" } }),
      db.collectionItem.findFirst({ where: { businessId: b.id, collection: { userId } } }),
      species ? db.userKin.findUnique({ where: { userId_speciesId: { userId, speciesId: species.id } } }) : null,
      db.user.findUnique({ where: { id: userId }, select: { activeKinId: true } }),
    ]);
    const cooldownEnds = last ? new Date(last.createdAt.getTime() + cfg.checkin.cooldownMinutes * 60_000) : null;
    me = {
      visits,
      saved: Boolean(saved),
      lastCheckInAt: last?.createdAt.toISOString() ?? null,
      cooldownEndsAt: cooldownEnds && cooldownEnds > now ? cooldownEnds.toISOString() : null,
      kin:
        uk && species
          ? {
              id: uk.id,
              level: uk.level,
              xp: uk.xp,
              stage: uk.stage,
              cycle: uk.cycle,
              status: uk.status,
              visits: uk.visits,
              isActiveCompanion: user?.activeKinId === uk.id,
              obtainedAt: uk.obtainedAt.toISOString(),
              ...(() => {
                const p = kinLevelProgress(uk.xp, uk.level, species.maxLevel, cfg.kin);
                return { ratio: p.ratio, xpToNext: p.xpToNext };
              })(),
            }
          : null,
    };
  }

  const social = (b.socialLinks ?? {}) as Record<string, string>;
  return {
    ...summary!,
    description: b.description,
    address: primary?.address ?? "",
    phone: b.phone,
    website: b.website,
    email: b.email,
    socialLinks: Object.fromEntries(Object.entries(social).filter(([, v]) => typeof v === "string")),
    cuisine: b.cuisine,
    tags: b.tags,
    logoUrl: b.media.find((m) => m.kind === "LOGO")?.url ?? null,
    media: b.media.filter((m) => m.kind !== "LOGO").map((m) => ({ id: m.id, kind: m.kind, url: m.url, thumbnailUrl: m.thumbnailUrl, alt: m.alt, width: m.width, height: m.height })),
    hours: b.hours.map((h) => ({ dayOfWeek: h.dayOfWeek, openMin: h.openMin, closeMin: h.closeMin })).sort((a, z) => a.dayOfWeek - z.dayOfWeek),
    menu: b.menuItems.map((m) => ({ id: m.id, name: m.name, description: m.description, priceCents: m.priceCents, section: m.section, isSignature: m.isSignature })),
    kinSpecies: species ? toSpeciesDTO(species) : null,
    rewards: b.rewards.filter((r) => isRewardAvailable(r, now)).map(toRewardDTO),
    quests: b.quests
      .filter((q) => !q.endsAt || q.endsAt > now)
      .map((q) => {
        const r = questRewardSchema.safeParse(q.reward);
        return { id: q.id, title: q.title, description: q.description, xp: r.success ? (r.data.xp ?? 0) : 0 };
      }),
    events: b.events.map(toEventDTO),
    reviews: b.reviews.map((r) => ({ id: r.id, rating: r.rating, body: r.body, author: r.user.profile?.displayName ?? "Explorer", createdAt: r.createdAt.toISOString() })),
    geofenceRadiusM: primary?.radiusM ?? 80,
    me,
  };
}

export async function toggleSaved(userId: string, businessId: string) {
  const collection =
    (await db.collection.findFirst({ where: { userId, isDefault: true } })) ??
    (await db.collection.create({ data: { userId, name: "Saved places", isDefault: true } }));
  const existing = await db.collectionItem.findUnique({ where: { collectionId_businessId: { collectionId: collection.id, businessId } } });
  if (existing) {
    await db.collectionItem.delete({ where: { id: existing.id } });
    return { saved: false };
  }
  await db.collectionItem.create({ data: { collectionId: collection.id, businessId } });
  return { saved: true };
}
