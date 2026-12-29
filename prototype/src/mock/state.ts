/**
 * Prototype state, persisted in localStorage on the device.
 * Static world content comes from the captured snapshot + the seed content definitions;
 * per-explorer progress lives here and is changed only by the demo backend.
 */
import snapshotJson from "../data/snapshot.json";
import { EVENTS, KINS, QUESTS, REWARDS, type DemoKin, type DemoReward } from "../../../prisma/seed-data/content";
import { DEFAULT_GAME_CONFIG, periodKeyFor, type QuestTypeName } from "@/lib/game";
import { nameFromEmail } from "@/lib/format";
import { localDay, onNextWeekday, slide } from "./time";
import type { BusinessDetailDTO, BusinessSummaryDTO, CareDTO, FriendDTO, FriendsDTO, KinSpeciesDTO, MeDTO, PantryDTO, PersonDTO, RewardDTO } from "@/types/dto";
import type { ManageDTO } from "@/features/business/types";

// ─── Snapshot (typed view) ────────────────────────────────────────────────
export interface QuestSnap { id: string; slug: string; title: string; description: string; type: string; business: { id: string; name: string; slug: string } | null; endsAt: string | null; periodKey: string; status: string; ratio: number; requirements: { label: string; current: number; target: number }[]; reward: { xp: number; label: string | null; rewardTitle: string | null; kinName: string | null; kinArt: string | null }; season: string | null }
interface EntSnap { id: string; status: string; cycle: number; unlockedAt: string; expiresAt: string | null; redeemedAt: string | null; reward: RewardDTO }
interface Snapshot {
  capturedAt: string;
  meta: unknown;
  me: MeDTO;
  explore: { sections: { key: string; title: string; subtitle: string; items: BusinessSummaryDTO[] }[]; weekend: BusinessDetailDTO["events"] };
  nearbyAll: BusinessSummaryDTO[];
  businesses: Record<string, BusinessDetailDTO>;
  kins: { entries: { species: KinSpeciesDTO; owned: { id: string; level: number; xp: number; stage: number; cycle: number; status: string; visits: number; obtainedAt: string } | null }[] };
  kinDetails: Record<string, { evolutionRecord: { cycle: number; completedAt: string; visits: number }[]; care: CareDTO; snacks: PantryDTO }>;
  /** By `questId:period`: which places already counted. */
  questProgress: Record<string, Record<string, { count: number; seen?: string[] }>>;
  friends: FriendsDTO;
  quests: { quests: QuestSnap[] };
  rewards: { available: EntSnap[]; history: EntSnap[] };
  passport: { cities: { slug: string; name: string; total: number; stamps: unknown[] }[] };
  badges: { badges: { slug: string; earnedAt: string | null }[] };
  activity: { items: { id: string; amount: number; reason: string; source: string; createdAt: string }[] };
  notifications: { items: Notif[] };
  leaderboards: Record<string, { entries: { userId: string; isMe: boolean; score: number; displayName: string; username: string; level: number; avatarUrl: string | null; rank: number }[]; me: unknown }>;
  myBusinesses: { businesses: { id: string; slug: string; name: string; status: string; publishedAt: string | null }[] };
  manage: ManageDTO;
  /** Moonlight's raw comings and goings (people are numbers), so the weekly report is worked out on the phone. */
  moonlight: MoonlightLog;
  analytics: Record<string, unknown>;
  bizRedemptions: { items: { id: string; reward: string; explorer: string; at: string }[] };
  admin: { overview: unknown; config: unknown; reports: { items: unknown[] }; businesses: Record<string, { items: unknown[] }> };
}
const captured = snapshotJson as unknown as Snapshot;
/** Moonlight's log exactly as captured; report.ts moves it by whole weeks. */
export const capturedLog = { log: captured.moonlight, capturedAt: captured.capturedAt };
export const snap: Snapshot = slide(captured, localDay(Date.now()) - localDay(Date.parse(captured.capturedAt)));
{
  const weekdayOf = new Map(EVENTS.filter((e) => e.weekday !== undefined).map((e) => [e.name, e.weekday!]));
  const settle = <E extends { name: string; startsAt: string; endsAt: string }>(list: E[]) => list.map((e) => (weekdayOf.has(e.name) ? onNextWeekday(e, weekdayOf.get(e.name)!) : e)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  snap.explore.weekend = settle(snap.explore.weekend);
  for (const b of Object.values(snap.businesses)) b.events = settle(b.events);
}

// ─── Content lookups ──────────────────────────────────────────────────────
// Everything asks through these, so a café set up on this phone behaves exactly like the captured ones.
export const MOONLIGHT_SLUG = "moonlight-cafe";
export type RewardRow = { def: DemoReward; dto: RewardDTO };
export const allPlaces = (): BusinessSummaryDTO[] => [...snap.nearbyAll, ...getWorld().places.map((p) => p.detail)];
export const bizBySlug = (slug: string) => snap.businesses[slug] ?? getWorld().places.find((p) => p.detail.slug === slug)?.detail;
export const bizById = (id: string) => Object.values(snap.businesses).find((b) => b.id === id) ?? getWorld().places.find((p) => p.detail.id === id)?.detail;
export const kinDefs = (): DemoKin[] => [...KINS, ...getWorld().places.flatMap((p) => (p.kin ? [p.kin] : []))];
export const allSpecies = (): KinSpeciesDTO[] => [...snap.kins.entries.map((e) => e.species), ...getWorld().places.flatMap((p) => (p.detail.kinSpecies ? [p.detail.kinSpecies] : []))];
export const speciesDTO = (slug: string) => allSpecies().find((s) => s.slug === slug)!;
export const kinDefForBusiness = (bizSlug: string) => kinDefs().find((k) => k.business === bizSlug) ?? null;
export const kinDef = (slug: string) => kinDefs().find((k) => k.key === slug)!;

/** The owner's view of a place, or undefined if nobody on this phone runs it. */
export const manageOf = (id: string): ManageDTO | undefined => (getWorld().manage.id === id ? getWorld().manage : getWorld().places.find((p) => p.manage.id === id)?.manage);

/** Reward definitions joined with the RewardDTO the UI shows. */
const capturedRewards = REWARDS.map((def) => ({ def, dto: snap.businesses[def.business]?.rewards.find((r) => r.title === def.title) })).filter((r): r is RewardRow => Boolean(r.dto));
export const rewardDefs = (): RewardRow[] => [...capturedRewards, ...getWorld().rewards];
/** False once the owner has paused it or the last one is gone. */
export function rewardIsLive(r: RewardRow) {
  const row = r.dto.business ? manageOf(r.dto.business.id)?.rewards.find((x) => x.id === r.dto.id) : undefined;
  return !row || (row.isActive && (row.inventory === null || row.redeemedCount < row.inventory));
}

/** Quests that exist in the snapshot (i.e. are active), with their rules from the seed content. */
export const questDefs = snap.quests.quests.flatMap((q) => {
  const def = QUESTS.find((d) => d.slug === q.slug);
  if (!def) return [];
  const requirements = def.requirements.map((r) => (r.type === "visit_business" ? { ...r, businessId: snap.businesses[r.businessId]?.id ?? r.businessId } : r));
  return [{ snap: q, def: { ...def, requirements } }];
});

// ─── Per-explorer state ───────────────────────────────────────────────────
export interface Notif { id: string; type: string; title: string; body: string; href: string | null; readAt: string | null; createdAt: string }
export interface KinState { id: string; slug: string; level: number; xp: number; stage: number; cycle: number; status: "ACTIVE" | "MAXED" | "RESET"; visits: number; obtainedAt: string; hearts: number; heartsAt: string; fed: number; pettedOn: string | null }
export interface Visit { id: string; businessId: string; at: number; xp: number; kinXp: number; flags: string[] }
export interface Ent { id: string; rewardId: string; status: "UNLOCKED" | "REDEEMED" | "EXPIRED"; cycle: number; unlockedAt: string; expiresAt: string | null; redeemedAt: string | null }
export interface Red { id: string; entId: string; code: string; status: "PENDING" | "REDEEMED" | "CANCELLED"; expiresAt: number; verifiedAt?: string }
export interface Explorer {
  id: string;
  email: string;
  password: string;
  isDemo: boolean;
  profile: { username: string; displayName: string; avatarUrl: string | null; bio: string | null; citySlug: string | null; interests: string[]; onboarded: boolean; privacy: MeDTO["profile"]["privacy"] };
  totalXp: number;
  streak: { current: number; longest: number; lastDate: string | null };
  kins: Record<string, KinState>;
  activeKinSlug: string | null;
  visits: Visit[];
  ledger: { id: string; amount: number; reason: string; source: string; at: string }[];
  quests: Record<string, { progress: Record<string, { count: number; seen?: string[] }>; status: "IN_PROGRESS" | "COMPLETED" | "CLAIMED" }>;
  ents: Ent[];
  reds: Red[];
  notifications: Notif[];
  badges: Record<string, string>;
  saved: string[];
  cycles: Record<string, { cycle: number; completedAt: string; visits: number }[]>;
  rsvps: string[];
  snacks: PantryDTO;
  friends: FriendDTO[];
  incoming: PersonDTO[];
  outgoing: PersonDTO[];
  /** Friend id → local day they last got a snack from this person. */
  sent: Record<string, string>;
}

export interface World {
  version: number;
  /** Local day this world was last opened, so it can catch up after a break. */
  day: number;
  session: string | null; // explorer id | "business" | "admin"
  explorers: Record<string, Explorer>;
  bizRedemptions: { id: string; reward: string; explorer: string; at: string; placeId?: string }[];
  manage: ManageDTO;
  /** Set up on this phone with "Put your place on the map". */
  places: { detail: BusinessDetailDTO; manage: ManageDTO; kin: DemoKin | null }[];
  /** Rewards owners added on this phone, for any place. */
  rewards: RewardRow[];
  /** Check-ins the demo turned down, for the weekly report. */
  refused: { placeId: string; reason: string; at: number }[];
  /** Reward codes from another phone that were already used here. */
  scanned: string[];
  /** Friends the presenter let walk in (purple menu), so "going together" can be shown with one phone. */
  walkIns: { friendId: string; placeId: string; at: number }[];
}

export interface MoonlightLog {
  /** Which number is Jade. */
  jade: number;
  /** w = came with a friend. */
  visits: { u: number; at: string; w?: 1 }[];
  first: Record<string, string>;
  refused: { reason: string | null; at: string }[];
  used: { title: string; costCents: number | null; at: string }[];
  seen: { date: string; map: number; opened: number }[];
  /** Levels of everyone raising Bigbrew except Jade, whose level lives on this phone. */
  kinLevels: number[];
}

const KEY = "libo-prototype-world";
const VERSION = 4;
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const DAY = 86_400_000;
const manilaDate = (t: number) => new Date(t + 8 * 3_600_000).toISOString().slice(0, 10);

function jadeFromSnapshot(): Explorer {
  const me = snap.me;
  const visits: Visit[] = [];
  for (const b of Object.values(snap.businesses)) {
    const n = b.me?.visits ?? 0;
    const last = b.me?.lastCheckInAt ? new Date(b.me.lastCheckInAt).getTime() : null;
    for (let i = 0; i < n && last; i++) visits.push({ id: uid(), businessId: b.id, at: last - i * 3 * DAY, xp: 50, kinXp: 120, flags: ["captured", ...(b.isHiddenGem ? ["hidden_gem"] : [])] });
  }
  visits.sort((a, b) => a.at - b.at);
  const kins: Record<string, KinState> = {};
  for (const e of snap.kins.entries) if (e.owned) {
    const c = snap.kinDetails[e.species.slug]!.care;
    kins[e.species.slug] = { ...e.owned, slug: e.species.slug, status: e.owned.status as KinState["status"], hearts: c.hearts, heartsAt: new Date().toISOString(), fed: c.fed, pettedOn: null };
  }
  const quests: Explorer["quests"] = {};
  for (const q of snap.quests.quests) quests[`${q.id}:${periodKeyFor(q.type as QuestTypeName, new Date(), DEFAULT_GAME_CONFIG.streak.timezone)}`] = { status: q.status as "IN_PROGRESS", progress: snap.questProgress[`${q.id}:${q.periodKey}`] ?? {} };
  const ents = [...snap.rewards.available, ...snap.rewards.history].map((e) => ({ id: e.id, rewardId: e.reward.id, status: e.status as Ent["status"], cycle: e.cycle, unlockedAt: e.unlockedAt, expiresAt: e.expiresAt, redeemedAt: e.redeemedAt }));
  const cycles: Explorer["cycles"] = {};
  for (const [slug, d] of Object.entries(snap.kinDetails)) if (d.evolutionRecord.length) cycles[slug] = d.evolutionRecord;
  const lastVisit = visits.at(-1)?.at ?? null;
  return {
    id: "jade",
    email: "jade@demo.libo.app",
    password: "explore2026",
    isDemo: true,
    profile: { username: me.profile.username, displayName: me.profile.displayName, avatarUrl: null, bio: me.profile.bio, citySlug: me.profile.city?.slug ?? null, interests: me.profile.interests, onboarded: true, privacy: me.profile.privacy },
    totalXp: me.level.totalXp,
    streak: { current: me.streak.current, longest: me.streak.longest, lastDate: lastVisit ? manilaDate(lastVisit) : null },
    kins,
    activeKinSlug: snap.kins.entries.find((e) => e.owned?.id === me.activeKin?.id)?.species.slug ?? null,
    visits,
    ledger: snap.activity.items.map((a) => ({ id: a.id, amount: a.amount, reason: a.reason, source: a.source, at: a.createdAt })),
    quests,
    ents,
    reds: [],
    notifications: snap.notifications.items,
    badges: Object.fromEntries(snap.badges.badges.filter((b) => b.earnedAt).map((b) => [b.slug, b.earnedAt!])),
    saved: [],
    cycles,
    rsvps: [],
    snacks: Object.values(snap.kinDetails)[0]!.snacks,
    friends: snap.friends.friends,
    incoming: snap.friends.incoming,
    outgoing: snap.friends.outgoing,
    sent: {},
  };
}

export function newExplorer(email: string, password: string): Explorer {
  const local = email.split("@")[0]!.replace(/[^a-z0-9_]/gi, "").toLowerCase().slice(0, 16) || "explorer";
  return {
    id: uid(),
    email,
    password,
    isDemo: false,
    profile: { username: local, displayName: nameFromEmail(email), avatarUrl: null, bio: null, citySlug: null, interests: [], onboarded: false, privacy: { visibility: "PUBLIC", shareActivity: true, allowFriendRequests: true, personalizedRecs: true, locationEnabled: false, notificationsEnabled: true } },
    totalXp: 0,
    streak: { current: 0, longest: 0, lastDate: null },
    kins: {},
    activeKinSlug: null,
    visits: [],
    ledger: [],
    quests: {},
    ents: [],
    reds: [],
    notifications: [{ id: uid(), type: "LEVEL_UP", title: "Welcome to LIBO!", body: "Check in at a place with a Kin to start your collection.", href: "/map", readAt: null, createdAt: new Date().toISOString() }],
    badges: {},
    saved: [],
    cycles: {},
    rsvps: [],
    snacks: { pandesal: 0, pinya: 0, angko: 0, pili: 0, buko: 0 },
    friends: [],
    incoming: [],
    outgoing: [],
    sent: {},
  };
}

function fresh(): World {
  const jade = jadeFromSnapshot();
  return { version: VERSION, day: localDay(Date.now()), session: null, explorers: { [jade.id]: jade }, bizRedemptions: snap.bizRedemptions.items, manage: structuredClone(snap.manage), places: [], rewards: [], refused: [], scanned: [], walkIns: [] };
}

/** After a break of several days, carry on as if the last visit was yesterday: the streak survives and check-ins work again. */
function catchUp(w: World): World {
  const today = localDay(Date.now());
  const missed = today - w.day - 1;
  if (missed > 0) {
    w = slide(w, missed);
    for (const x of Object.values(w.explorers)) for (const v of x.visits) v.at += missed * DAY;
    for (const r of w.refused) r.at += missed * DAY;
    w.walkIns = [];
  }
  return { ...w, day: today };
}

let world: World | null = null;
export function getWorld(): World {
  if (world) return world;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as World) : null;
    world = parsed?.version === VERSION ? catchUp(parsed) : fresh();
  } catch {
    world = fresh();
  }
  return world;
}
export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(world));
  } catch {
    /* storage full or unavailable — state stays in memory */
  }
}
export function resetWorld() {
  world = fresh();
  save();
}
export const currentExplorer = (): Explorer | null => {
  const w = getWorld();
  return w.session && w.explorers[w.session] ? w.explorers[w.session]! : null;
};
