import "server-only";
import type { Prisma } from "@prisma/client";
import { boundingBox, RARITY_ORDER, type LatLng } from "@/lib/game";
import type { BusinessSummaryDTO, EventDTO } from "@/types/dto";
import { HOME_REGION } from "@/services/map/pack";
import { FIRST_SUGGESTIONS, isNamed, kindsLike, parseSearch, suggest, THINGS_TO_DO, type ParsedSearch } from "@/lib/search";
import { db } from "../db";
import { publishedWhere, summaryInclude, toEventDTO, toSummaries, applyFilters } from "./business.service";

const RARE_AND_UP = (Object.keys(RARITY_ORDER) as (keyof typeof RARITY_ORDER)[]).filter((r) => RARITY_ORDER[r] >= RARITY_ORDER.RARE);

export async function searchBusinesses(raw: string, origin: LatLng | null, userId: string | null) {
  const parsed = parseSearch(raw);
  let results = await find(raw, parsed, origin, userId);
  // Nothing within reach: the closest ones are more use than an empty page.
  if (!results.length && parsed.intents.nearMe) results = await find(raw, { ...parsed, intents: { ...parsed.intents, nearMe: false } }, origin, userId);
  return { query: raw, parsed, results };
}

async function find(raw: string, { text, place, intents }: ParsedSearch, origin: LatLng | null, userId: string | null) {
  const like = (contains: string) => ({ contains, mode: "insensitive" as const });
  const and: Prisma.BusinessWhereInput[] = [];
  if (text) {
    // Tags are phrases ("live music"), so a word inside one has to count too.
    const tagged = await db.$queryRaw<{ id: string }[]>`SELECT id FROM "Business" WHERE EXISTS (SELECT 1 FROM unnest(tags || cuisine) AS tag WHERE position(${text} IN lower(tag)) > 0)`;
    and.push({
      OR: [
        { name: like(text) },
        { tagline: like(text) },
        { description: like(text) },
        { id: { in: tagged.map((b) => b.id) } },
        { category: { name: like(text) } },
        { neighborhood: { name: like(text) } },
        { rewards: { some: { isActive: true, title: like(text) } } },
        { events: { some: { isActive: true, name: like(text) } } },
        { kinSpecies: { some: { name: like(text) } } },
      ],
    });
  }
  if (place) and.push({ OR: [{ city: { name: like(place) } }, { neighborhood: { name: like(place) } }] });
  if (intents.categories) and.push({ category: { slug: { in: intents.categories } } });
  if (intents.thingsToDo) and.push({ category: { slug: { in: THINGS_TO_DO } } });
  if (intents.events) and.push({ events: { some: { isActive: true, endsAt: { gte: new Date() } } } });
  // The wishes the database can narrow down; applyFilters below has the last word on all of them.
  if (intents.rareKins) and.push({ kinSpecies: { some: { rarity: { in: RARE_AND_UP } } } });
  if (intents.rewards) and.push({ rewards: { some: { isActive: true } } });
  if (intents.quests) and.push({ quests: { some: { isActive: true } } });
  if (intents.nearMe && origin) {
    const box = boundingBox(origin, 5000);
    and.push({ locations: { some: { isPrimary: true, lat: { gte: box.minLat, lte: box.maxLat }, lng: { gte: box.minLng, lte: box.maxLng } } } });
  }

  const narrowed: Prisma.BusinessWhereInput = and.length ? { OR: [{ AND: and }, { name: like(raw.trim()) }] } : {};
  const rows = await db.business.findMany({ where: { AND: [publishedWhere(), narrowed] }, include: summaryInclude, take: 100 });
  const found = await toSummaries(rows, { userId, origin });
  const fits = new Set(applyFilters(found, intents).filter((b) => !intents.nearMe || !origin || (b.distanceM ?? Infinity) < 5000));
  return found.filter((b) => isNamed(b.name, raw) || fits.has(b)).sort((a, b) => (a.distanceM ?? 1e12) - (b.distanceM ?? 1e12));
}

export async function searchSuggestions(typed: string) {
  const p = typed.trim();
  if (p.length < 2) return { suggestions: FIRST_SUGGESTIONS };
  const like = { contains: p, mode: "insensitive" as const };
  const open = { businesses: { some: publishedWhere() } }; // never suggest something that leads nowhere
  const [kinds, places, areas] = await Promise.all([
    db.category.findMany({ where: { ...open, OR: [{ name: like }, { slug: { in: kindsLike(p) } }] }, select: { name: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
    db.business.findMany({ where: { ...publishedWhere(), name: like }, select: { name: true, slug: true, category: { select: { name: true } }, neighborhood: { select: { name: true } }, city: { select: { name: true } } }, orderBy: { name: "asc" }, take: 5 }),
    db.neighborhood.findMany({ where: { ...open, name: like }, select: { name: true }, take: 3 }),
  ]);
  return { suggestions: suggest({ kinds: kinds.map((k) => k.name), places: places.map((b) => ({ name: b.name, slug: b.slug, about: [b.category.name, b.neighborhood?.name ?? b.city.name] })), areas: areas.map((a) => a.name) }) };
}

// ─── Explore feed ──────────────────────────────────────────────────────────

export interface ExploreSection {
  key: string;
  title: string;
  subtitle: string;
  items: BusinessSummaryDTO[];
}

export async function exploreFeed(userId: string | null, origin: LatLng | null) {
  const now = new Date();
  const rows = await db.business.findMany({ where: publishedWhere(), include: summaryInclude, take: 200 });
  const all = await toSummaries(rows, { userId, origin, now });

  const since = new Date(now.getTime() - 14 * 86_400_000);
  const trendingCounts = await db.checkIn.groupBy({ by: ["businessId"], where: { status: "VERIFIED", createdAt: { gte: since } }, _count: { _all: true } });
  const trend = new Map(trendingCounts.map((t) => [t.businessId, t._count._all]));

  const profile = userId ? await db.profile.findUnique({ where: { userId }, select: { interests: true, personalizedRecs: true } }) : null;
  const interests = profile?.personalizedRecs ? profile.interests : [];

  const byDistance = [...all].sort((a, b) => (a.distanceM ?? 1e12) - (b.distanceM ?? 1e12));
  const sections: ExploreSection[] = [
    { key: "near", title: "Near You", subtitle: origin ? "A short walk away" : `Around ${HOME_REGION.name}`, items: byDistance.slice(0, 10) },
    { key: "for-you", title: "For You", subtitle: interests.length ? "Picked from your interests" : "Explorer favourites", items: all.filter((b) => !b.visited && (!interests.length || interests.includes(b.category.slug))).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 10) },
    { key: "trending", title: "Trending", subtitle: "Most visited in the last two weeks", items: [...all].sort((a, b) => (trend.get(b.id) ?? 0) - (trend.get(a.id) ?? 0)).filter((b) => (trend.get(b.id) ?? 0) > 0).slice(0, 10) },
    { key: "rewards", title: "Rewards Near You", subtitle: "Real perks waiting to be unlocked", items: byDistance.filter((b) => b.rewardTitle).slice(0, 10) },
    { key: "rare", title: "Rare Kins", subtitle: "Companions few explorers have found", items: all.filter((b) => b.kin && RARITY_ORDER[b.kin.rarity] >= RARITY_ORDER.RARE).sort((a, b) => RARITY_ORDER[b.kin!.rarity] - RARITY_ORDER[a.kin!.rarity]).slice(0, 10) },
    { key: "gems", title: "Hidden Gems", subtitle: "Loved by the few who've found them", items: all.filter((b) => b.isHiddenGem).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 10) },
    { key: "new", title: "New on LIBO", subtitle: "Just joined the map", items: all.filter((b) => b.isNew).slice(0, 10) },
  ].filter((s) => s.items.length > 0);

  // Explore This Weekend: events between now and the end of the coming Sunday.
  const end = new Date(now.getTime() + 8 * 86_400_000);
  const events = await db.event.findMany({
    where: { isActive: true, endsAt: { gte: now }, startsAt: { lte: end } },
    include: { business: { select: { slug: true, name: true } }, _count: { select: { participations: true } } },
    orderBy: { startsAt: "asc" },
    take: 10,
  });
  return { sections, weekend: events.map(toEventDTO) as EventDTO[] };
}
