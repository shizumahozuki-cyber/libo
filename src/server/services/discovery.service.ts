import "server-only";
import type { Prisma } from "@prisma/client";
import { RARITY_ORDER, type LatLng } from "@/lib/game";
import type { BusinessSummaryDTO, EventDTO } from "@/types/dto";
import { HOME_REGION } from "@/services/map/pack";
import { db } from "../db";
import { publishedWhere, summaryInclude, toEventDTO, toSummaries, applyFilters, type NearbyFilters } from "./business.service";

/**
 * Search understands plain names plus a few natural intents:
 * "near me", "rare kins", "with rewards", "open now", "new", "things to do", "cafes in Daet".
 */
interface ParsedQuery {
  text: string;
  place: string | null;
  intents: NearbyFilters & { nearMe?: boolean; thingsToDo?: boolean; events?: boolean };
}

const CATEGORY_SYNONYMS: Record<string, string> = {
  cafe: "coffee", cafes: "coffee", café: "coffee", cafés: "coffee", coffee: "coffee", kape: "coffee",
  food: "food", restaurant: "food", restaurants: "food", eat: "food", kain: "food",
  shop: "shopping", shops: "shopping", shopping: "shopping",
  bar: "nightlife", bars: "nightlife", nightlife: "nightlife",
  gym: "fitness", fitness: "fitness", art: "arts", arts: "arts", gallery: "arts", museum: "arts",
  park: "nature", parks: "nature", nature: "nature", games: "gaming", gaming: "gaming", arcade: "gaming",
};

export function parseSearch(raw: string): ParsedQuery {
  let q = ` ${raw.toLowerCase().trim()} `;
  const intents: ParsedQuery["intents"] = {};
  const take = (re: RegExp) => {
    const hit = re.test(q);
    if (hit) q = q.replace(re, " ");
    return hit;
  };
  if (take(/\b(near me|nearby|around me|places near me)\b/)) intents.nearMe = true;
  if (take(/\brare\s*kins?\b/)) intents.rareKins = true;
  if (take(/\b(with\s+)?rewards?\b/)) intents.rewards = true;
  if (take(/\bopen\s*now\b/)) intents.openNow = true;
  if (take(/\b(new|newest)\b/)) intents.isNew = true;
  if (take(/\bquests?\b/)) intents.quests = true;
  if (take(/\b(events?|happening)\b/)) intents.events = true;
  if (take(/\bthings to do\b/)) intents.thingsToDo = true;
  let place: string | null = null;
  const inMatch = q.match(/\s(?:in|at|sa)\s+([a-z\s]+?)\s*$/);
  if (inMatch?.[1]) {
    place = inMatch[1].trim();
    q = q.replace(inMatch[0], " ");
  }
  const words = q.split(/\s+/).filter(Boolean);
  const cats = new Set<string>();
  const rest: string[] = [];
  for (const w of words) {
    const c = CATEGORY_SYNONYMS[w];
    if (c) cats.add(c);
    else rest.push(w);
  }
  if (cats.size) intents.categories = [...cats];
  return { text: rest.join(" ").trim(), place, intents };
}

export async function searchBusinesses(raw: string, origin: LatLng | null, userId: string | null) {
  const parsed = parseSearch(raw);
  const and: Prisma.BusinessWhereInput[] = [publishedWhere()];
  if (parsed.text) {
    const t = parsed.text;
    and.push({
      OR: [
        { name: { contains: t, mode: "insensitive" } },
        { tagline: { contains: t, mode: "insensitive" } },
        { description: { contains: t, mode: "insensitive" } },
        { tags: { hasSome: t.split(" ") } },
        { cuisine: { hasSome: t.split(" ").map((w) => w[0]!.toUpperCase() + w.slice(1)) } },
        { category: { name: { contains: t, mode: "insensitive" } } },
        { neighborhood: { name: { contains: t, mode: "insensitive" } } },
        { rewards: { some: { isActive: true, title: { contains: t, mode: "insensitive" } } } },
        { events: { some: { isActive: true, name: { contains: t, mode: "insensitive" } } } },
        { kinSpecies: { some: { name: { contains: t, mode: "insensitive" } } } },
      ],
    });
  }
  if (parsed.place) {
    const p = parsed.place;
    and.push({ OR: [{ city: { name: { contains: p, mode: "insensitive" } } }, { neighborhood: { name: { contains: p, mode: "insensitive" } } }] });
  }
  if (parsed.intents.thingsToDo) and.push({ category: { slug: { in: ["entertainment", "arts", "nature", "gaming", "family"] } } });
  if (parsed.intents.events) and.push({ events: { some: { isActive: true, endsAt: { gte: new Date() } } } });

  const rows = await db.business.findMany({ where: { AND: and }, include: summaryInclude, take: 60 });
  let list = applyFilters(await toSummaries(rows, { userId, origin }), parsed.intents);
  if (parsed.intents.nearMe && origin) list = list.filter((b) => (b.distanceM ?? Infinity) < 5000);
  list.sort((a, b) => (a.distanceM ?? 1e12) - (b.distanceM ?? 1e12));
  return { query: raw, parsed, results: list };
}

export async function searchSuggestions(prefix: string) {
  const p = prefix.trim();
  if (p.length < 2) return { suggestions: DEFAULT_SUGGESTIONS };
  const [biz, hoods, cats] = await Promise.all([
    db.business.findMany({ where: { ...publishedWhere(), name: { contains: p, mode: "insensitive" } }, select: { name: true, slug: true }, take: 5 }),
    db.neighborhood.findMany({ where: { name: { contains: p, mode: "insensitive" } }, select: { name: true }, take: 3 }),
    db.category.findMany({ where: { name: { contains: p, mode: "insensitive" } }, select: { name: true }, take: 3 }),
  ]);
  return {
    suggestions: [
      ...biz.map((b) => ({ kind: "place" as const, label: b.name, href: `/place/${b.slug}` })),
      ...cats.map((c) => ({ kind: "query" as const, label: `${c.name} near me`, query: `${c.name} near me` })),
      ...hoods.map((h) => ({ kind: "query" as const, label: `Things to do in ${h.name}`, query: `things to do in ${h.name}` })),
    ],
  };
}

const DEFAULT_SUGGESTIONS = [
  { kind: "query" as const, label: "Coffee near me", query: "coffee near me" },
  { kind: "query" as const, label: "Restaurants with rewards", query: "restaurants with rewards" },
  { kind: "query" as const, label: "Rare Kins", query: "rare kins" },
  { kind: "query" as const, label: "Cafés in Daet", query: "cafes in daet" },
  { kind: "query" as const, label: "Things to do", query: "things to do" },
];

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
