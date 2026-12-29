/**
 * On-device demo backend for the LIBO prototype APK.
 *
 * Implements the same /api contract as the real server, using LIBO's real game engines
 * (src/lib/game) for check-in validation, XP, Kin progress/evolution, abilities, quests,
 * reward eligibility and badges. State lives in localStorage on the phone.
 *
 * PROTOTYPE ONLY: nothing here is secure — a real deployment validates everything on the server.
 */
import QRCode from "qrcode";
import {
  DEFAULT_GAME_CONFIG as CFG,
  advanceStreak,
  applyKinXp,
  applyQuestEvent,
  badgeCriteriaSchema,
  badgeProgress,
  computeAbilityBonus,
  computeCheckinXp,
  describeRequirement,
  describeRequirementShort,
  displayStreak,
  evaluateCheckin,
  explorerTitle,
  favouriteOf,
  feed,
  haversineM,
  heartsNow,
  isBadgeEarned,
  isOpenAt,
  isSpeciesObtainable,
  kinLevelProgress,
  levelForXp,
  levelProgress,
  localDateKey,
  localDayOfWeek,
  MAX_HEARTS,
  meetsRequirement,
  periodKeyFor,
  pet,
  questRatio,
  requirementProgress,
  requirementTarget,
  SNACK_LIMIT,
  snackFor,
  startOfLocalDay,
  sumXp,
  trickLearned,
  RARITY_ORDER,
  type ExplorerStats,
  type QuestEvent,
  type QuestTypeName,
  type RarityName,
  type RewardRequirement,
  type Snack,
} from "@/lib/game";
import { BADGES, type DemoKin } from "../../../prisma/seed-data/content";
import { visitsToKinLevel } from "@/lib/game/kin";
import { getTemplate } from "@/lib/kin-templates";
import type { MetaDTO } from "@/hooks/queries";
import type { ManageDTO } from "@/features/business/types";
import type { BusinessDetailDTO, BusinessSummaryDTO, CareDTO, FriendDTO, KinSpeciesDTO, MeDTO, PersonDTO, RewardDTO } from "@/types/dto";
import type { CheckinResult, KinGrowth } from "@/types/checkin";
import {
  MOONLIGHT_SLUG, allPlaces, allSpecies, bizById, bizBySlug, currentExplorer, getWorld, kinDef, kinDefForBusiness, manageOf, newExplorer, questDefs, rewardDefs, rewardIsLive, save, snap, speciesDTO, uid,
  type Ent, type Explorer, type KinState, type Notif,
} from "./state";
import { weekReport } from "./report";

type Res = { status: number; body: unknown };
const ok = (body: unknown, status = 200): Res => ({ status, body });
const fail = (status: number, code: string, message: string): Res => ({ status, body: { error: { code, message } } });
const TZ = CFG.streak.timezone;
const nowIso = () => new Date().toISOString();

// ─── Helpers ──────────────────────────────────────────────────────────────
function origin(q: URLSearchParams) {
  const lat = Number(q.get("lat"));
  const lng = Number(q.get("lng"));
  return q.has("lat") && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

function notify(x: Explorer, n: Omit<Notif, "id" | "readAt" | "createdAt">) {
  x.notifications.unshift({ ...n, id: uid(), readAt: null, createdAt: nowIso() });
  x.notifications = x.notifications.slice(0, 60);
}

function addXp(x: Explorer, amount: number, reason: string, source: string) {
  if (amount <= 0) return;
  x.totalXp += amount;
  x.ledger.unshift({ id: uid(), amount, reason, source, at: nowIso() });
}

const visitedIds = (x: Explorer | null) => new Set((x?.visits ?? []).map((v) => v.businessId));

function summary(b: BusinessSummaryDTO, x: Explorer | null, o: { lat: number; lng: number } | null): BusinessSummaryDTO {
  const detail = bizBySlug(b.slug);
  return {
    ...b,
    visited: visitedIds(x).has(b.id),
    distanceM: o ? Math.round(haversineM(o, b)) : null,
    inSeason: Boolean(currentSeason() && (manageOf(b.id)?.joinsSeason ?? b.inSeason)),
    isOpenNow: detail?.hours.length ? isOpenAt(detail.hours, new Date(), TZ) : b.isOpenNow,
    ...ownerChanges(b),
  };
}

const currentSeason = () => {
  const s = (snap.meta as MetaDTO).season;
  return s && s.startsAt <= nowIso() && nowIso() <= s.endsAt ? s : null;
};
const today = () => localDateKey(new Date(), TZ);
const careState = (k: KinState) => ({ hearts: k.hearts, heartsAt: new Date(k.heartsAt), fed: k.fed, pettedOn: k.pettedOn });
const favourite = (slug: string) => favouriteOf({ slug, favouriteSnack: kinDef(slug).snack });
const careDTO = (k: KinState): CareDTO => ({ hearts: heartsNow(careState(k), new Date()), fed: k.fed, favourite: favourite(k.slug), pettedToday: k.pettedOn === today() });
const newKin = (slug: string): KinState => ({ id: uid(), slug, level: 1, xp: 0, stage: 1, cycle: 0, status: "ACTIVE", visits: 0, obtainedAt: nowIso(), hearts: 3, heartsAt: nowIso(), fed: 0, pettedOn: null });

/** A place's card follows its owner: new name, new photo, reward added or paused. */
function ownerChanges(b: BusinessSummaryDTO): Partial<BusinessSummaryDTO> {
  const m = manageOf(b.id);
  if (!m) return {};
  const cover = m.media.find((x) => x.kind === "COVER");
  return { name: m.name, tagline: m.tagline, coverUrl: cover?.url ?? null, thumbUrl: cover?.thumbnailUrl ?? cover?.url ?? null, rewardTitle: rewardDefs().find((r) => r.def.business === b.slug && rewardIsLive(r))?.dto.title ?? null };
}

function kinProgress(k: KinState, x: Explorer) {
  const def = kinDef(k.slug);
  const p = kinLevelProgress(k.xp, k.level, def.maxLevel, CFG.kin);
  return { id: k.id, level: k.level, xp: k.xp, stage: k.stage, cycle: k.cycle, status: k.status, visits: k.visits, ratio: p.ratio, xpToNext: p.xpToNext, isActiveCompanion: x.activeKinSlug === k.slug, obtainedAt: k.obtainedAt };
}

function stats(x: Explorer): ExplorerStats {
  const verified = x.visits;
  const distinct = [...new Set(verified.map((v) => v.businessId))].map(bizById).filter(Boolean) as BusinessDetailDTO[];
  const categoryVisits: Record<string, number> = {};
  for (const b of distinct) categoryVisits[b.category.slug] = (categoryVisits[b.category.slug] ?? 0) + 1;
  const completedQuests = Object.values(x.quests).filter((q) => q.status !== "IN_PROGRESS").length;
  return {
    checkins: verified.length,
    distinctBusinesses: distinct.length,
    categoryVisits,
    kinRarities: Object.keys(x.kins).map((s) => kinDef(s).rarity as RarityName),
    kinCycles: Object.values(x.cycles).reduce((n, c) => n + c.length, 0),
    rewardsRedeemed: x.ents.filter((e) => e.status === "REDEEMED").length,
    hiddenGems: new Set(verified.filter((v) => v.flags.includes("hidden_gem")).map((v) => v.businessId)).size,
    neighborhoods: new Set(distinct.map((b) => b.neighborhood).filter(Boolean)).size,
    weekendVisits: verified.filter((v) => v.xp > 0 && [0, 6].includes(localDayOfWeek(new Date(v.at), TZ))).length,
    questsCompleted: completedQuests,
  };
}

function evaluateBadges(x: Explorer) {
  const s = stats(x);
  const earned: { slug: string; name: string; icon: string; xpReward: number }[] = [];
  for (const b of BADGES) {
    if (x.badges[b.slug]) continue;
    const c = badgeCriteriaSchema.safeParse(b.criteria);
    if (c.success && isBadgeEarned(c.data, s)) {
      x.badges[b.slug] = nowIso();
      earned.push({ slug: b.slug, name: b.name, icon: b.icon, xpReward: b.xpReward });
      notify(x, { type: "BADGE_EARNED", title: `Badge earned: ${b.name}`, body: "Added to your profile.", href: "/profile" });
    }
  }
  return earned;
}

function eligibilityCtx(x: Explorer, def: ReturnType<typeof rewardDefs>[number]["def"]) {
  const kin = def.kin ? x.kins[def.kin] : undefined;
  const bizId = bizBySlug(def.business)!.id;
  return {
    now: new Date(),
    kinLevel: kin?.level ?? null,
    visits: def.resetsKin && kin ? kin.visits : x.visits.filter((v) => v.businessId === bizId && v.xp > 0).length,
    userLevel: levelForXp(x.totalXp, CFG.levels),
    completedQuestIds: Object.entries(x.quests).filter(([, q]) => q.status !== "IN_PROGRESS").map(([k]) => k.split(":")[0]!),
    badgeSlugs: Object.keys(x.badges),
  };
}

function unlockRewards(x: Explorer, bizSlug?: string) {
  const unlocked: { userRewardId: string; rewardId: string; title: string; businessName: string | null }[] = [];
  for (const row of rewardDefs()) {
    const { def, dto } = row;
    if (bizSlug && def.business !== bizSlug) continue;
    if (dto.remaining === 0 || !rewardIsLive(row)) continue;
    const kin = def.kin ? x.kins[def.kin] : undefined;
    if (def.resetsKin && !kin) continue;
    const cycle = def.resetsKin ? kin!.cycle : 0;
    if (x.ents.some((e) => e.rewardId === dto.id && e.cycle === cycle)) continue;
    if (!meetsRequirement(def.requirement as RewardRequirement, eligibilityCtx(x, def))) continue;
    const ent: Ent = { id: uid(), rewardId: dto.id, status: "UNLOCKED", cycle, unlockedAt: nowIso(), expiresAt: def.validityDays ? new Date(Date.now() + def.validityDays * 86_400_000).toISOString() : null, redeemedAt: null };
    x.ents.push(ent);
    unlocked.push({ userRewardId: ent.id, rewardId: dto.id, title: dto.title, businessName: dto.business?.name ?? null });
    notify(x, { type: "REWARD_UNLOCKED", title: "Reward unlocked!", body: `${dto.title} is waiting for you at ${dto.business?.name}.`, href: "/rewards" });
  }
  return unlocked;
}

/** What a reward code tells another phone in a two-phone demo. The real app looks codes up on the server instead. */
interface Pass { p: string; t: string; n: string; e: number; k: string | null; c: number }
const writePass = (v: object) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function readPass<V extends object = Pass>(s: string): V | null {
  try {
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))) as V & { n?: unknown; e?: unknown };
    return typeof v.n === "string" && typeof v.e === "number" ? v : null;
  } catch {
    return null;
  }
}

/** Rotating in-store code (prototype: deterministic hash, not a secret). */
function checkinCode(bizId: string, window: number) {
  let h = 2166136261;
  for (const c of `${bizId}:${window}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const A = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += A[Math.abs(h) % A.length];
    h = Math.imul(h ^ (i + 7), 16777619);
  }
  return out;
}
const codeWindow = (t = Date.now()) => Math.floor(t / 1000 / CFG.checkin.qrWindowSeconds);

// ─── /api/me ──────────────────────────────────────────────────────────────
function meDTO(x: Explorer): MeDTO {
  const lp = levelProgress(x.totalXp, CFG.levels);
  const ak = x.activeKinSlug ? x.kins[x.activeKinSlug] : null;
  const akSpecies = ak ? speciesDTO(ak.slug) : null;
  const akEvo = akSpecies?.evolutions.find((e) => e.stage === ak!.stage);
  const city = (snap.meta as { cities: { slug: string; name: string }[] }).cities.find((c) => c.slug === x.profile.citySlug);
  const s = stats(x);
  return {
    id: x.id,
    email: x.email,
    role: "USER",
    emailVerified: true,
    isDemo: x.isDemo,
    profile: { ...x.profile, city: city ? { slug: city.slug, name: city.name } : null },
    level: { level: lp.level, totalXp: lp.totalXp, xpIntoLevel: lp.xpIntoLevel, xpToNext: lp.xpToNext, nextLevelXp: lp.nextLevelXp, ratio: lp.ratio, title: explorerTitle(lp.level) },
    streak: { current: displayStreak(x.streak, localDateKey(new Date(), TZ), CFG.streak.graceDays), longest: x.streak.longest },
    activeKin: ak && akSpecies && akEvo ? { id: ak.id, name: akSpecies.name, stageName: akEvo.name, artworkKey: akEvo.artworkKey, level: ak.level, rarity: akSpecies.rarity, hearts: careDTO(ak).hearts } : null,
    stats: { placesVisited: s.distinctBusinesses, kinsCollected: Object.keys(x.kins).length, badges: Object.keys(x.badges).length, rewardsRedeemed: s.rewardsRedeemed, checkins: s.checkins, neighborhoods: s.neighborhoods, friends: x.friends.length },
    unreadNotifications: x.notifications.filter((n) => !n.readAt).length,
    businesses: [],
  };
}

// ─── Business detail ──────────────────────────────────────────────────────
function businessDetail(slugOrId: string, x: Explorer | null, o: { lat: number; lng: number } | null): BusinessDetailDTO | null {
  const b = bizBySlug(slugOrId) ?? bizById(slugOrId);
  if (!b) return null;
  const base = summary(b, x, o);
  let me: BusinessDetailDTO["me"] = null;
  if (x) {
    const here = x.visits.filter((v) => v.businessId === b.id);
    const last = here.at(-1);
    const cooldownEnds = last ? last.at + CFG.checkin.cooldownMinutes * 60_000 : 0;
    const kd = kinDefForBusiness(b.slug);
    const k = kd ? x.kins[kd.key] : undefined;
    me = { visits: here.length, saved: x.saved.includes(b.id), lastCheckInAt: last ? new Date(last.at).toISOString() : null, cooldownEndsAt: cooldownEnds > Date.now() ? new Date(cooldownEnds).toISOString() : null, kin: k ? kinProgress(k, x) : null };
  }
  const managed = manageOf(b.id);
  return {
    ...b,
    ...base,
    // What the owner changed on this phone shows up for customers straight away.
    ...(managed ? { name: managed.name, tagline: managed.tagline, description: managed.description, hours: managed.hours, phone: managed.phone, media: managed.media.map((x) => ({ width: null, height: null, ...x })) as BusinessDetailDTO["media"] } : {}),
    events: b.events.map((e) => ({ ...e, going: e.going + (x?.rsvps.includes(e.id) ? 1 : 0) })),
    rewards: rewardDefs().filter((r) => r.def.business === b.slug && rewardIsLive(r)).map((r) => r.dto),
    me,
  };
}

// ─── Check-in ─────────────────────────────────────────────────────────────
/** Adds bond XP to one Kin and reports what changed. */
function growKin(x: Explorer, k: KinState, gained: number, collected: boolean): KinGrowth {
  const def = kinDef(k.slug);
  const species = speciesDTO(k.slug);
  const ratioBefore = collected ? 0 : kinLevelProgress(k.xp, k.level, def.maxLevel, CFG.kin).ratio;
  const p = applyKinXp({ xp: k.xp, level: k.level, stage: k.stage }, gained, def.maxLevel, species.evolutions.map((e) => ({ stage: e.stage, minLevel: e.minLevel, name: e.name })), CFG.kin);
  Object.assign(k, { xp: p.xpAfter, level: p.levelAfter, stage: p.stageAfter, visits: k.visits + (gained > 0 ? 1 : 0), ...(p.reachedMax ? { status: "MAXED" } : {}) });
  const evoAfter = species.evolutions.find((e) => e.stage === p.stageAfter)!;
  const evoBefore = species.evolutions.find((e) => e.stage === p.stageBefore)!;
  if (p.leveledUp) notify(x, { type: "KIN_LEVEL_UP", title: `${species.name} reached level ${p.levelAfter}`, body: !p.reachedMax ? "Keep visiting to grow your bond." : def.business ? "Max level! A reward is waiting." : "Max level! Fully grown.", href: `/kins/${k.id}` });
  if (p.evolved) notify(x, { type: "KIN_EVOLVED", title: "Your Kin evolved!", body: `${evoBefore.name} became ${evoAfter.name}.`, href: `/kins/${k.id}` });
  return {
    userKinId: k.id, speciesName: species.name, speciesSlug: species.slug, rarity: species.rarity, collected, xpGained: p.applied,
    levelBefore: p.levelBefore, levelAfter: p.levelAfter, stageBefore: p.stageBefore, stageAfter: p.stageAfter, stageName: evoAfter.name,
    artworkKey: evoAfter.artworkKey, previousArtworkKey: evoBefore.artworkKey, evolved: p.evolved, reachedMax: p.reachedMax, maxLevel: def.maxLevel,
    ratio: kinLevelProgress(p.xpAfter, p.levelAfter, def.maxLevel, CFG.kin).ratio, ratioBefore,
  };
}

const WINDOW = CFG.play.togetherWindowMinutes * 60_000;
const paidTogether = (x: Explorer) => x.ledger.some((l) => l.source === "TOGETHER" && localDateKey(new Date(l.at), TZ) === today());
/** Friends who are here too: accounts on this phone, or friends the presenter let walk in. */
function friendsHere(x: Explorer, placeId: string) {
  const since = Date.now() - WINDOW;
  const walkIns = getWorld().walkIns.filter((w) => w.placeId === placeId && w.at >= since).flatMap((w) => x.friends.filter((f) => f.id === w.friendId));
  const local = Object.values(getWorld().explorers).filter((o) => o.id !== x.id && x.friends.some((f) => f.id === o.id) && o.visits.some((v) => v.businessId === placeId && v.at >= since));
  return { walkIns, local };
}
function goTogether(x: Explorer, b: BusinessDetailDTO) {
  const { walkIns, local } = friendsHere(x, b.id);
  const names = [...walkIns.map((f) => f.displayName), ...local.map((o) => o.profile.displayName)];
  if (!names.length) return null;
  const xp = paidTogether(x) ? 0 : CFG.play.togetherXp;
  x.visits.at(-1)?.flags.push("together");
  for (const o of local) {
    if (paidTogether(o)) continue;
    addXp(o, CFG.play.togetherXp, `Together with ${x.profile.displayName}`, "TOGETHER");
    notify(o, { type: "FRIEND_ACTIVITY", title: `${x.profile.displayName} joined you at ${b.name}`, body: `You get ${CFG.play.togetherXp} XP for going together.`, href: "/friends" });
  }
  return { names, xp };
}
/**
 * Purple menu, for showing this off with one phone: a friend walks into the café. If this person checked in
 * there a moment ago they both get the bonus now; otherwise it waits for their check-in.
 */
export function friendWalksIn(): string | null {
  const x = currentExplorer();
  const friend = x?.friends[0];
  if (!x || !friend) return null;
  const last = [...x.visits].reverse().find((v) => v.xp > 0 && v.at >= Date.now() - WINDOW);
  const place = last ? bizById(last.businessId)! : bizBySlug(MOONLIGHT_SLUG)!;
  getWorld().walkIns.push({ friendId: friend.id, placeId: place.id, at: Date.now() });
  if (last && !paidTogether(x)) {
    last.flags.push("together");
    addXp(x, CFG.play.togetherXp, `Together with ${friend.displayName}`, "TOGETHER");
    notify(x, { type: "FRIEND_ACTIVITY", title: `${friend.displayName} joined you at ${place.name}`, body: `You get ${CFG.play.togetherXp} XP for going together.`, href: "/friends" });
  }
  save();
  return last ? `${friend.displayName} joined you at ${place.name}` : `${friend.displayName} is at ${place.name} now. Check in there too!`;
}

function performCheckin(x: Explorer, body: { businessId: string; position: { lat: number; lng: number; accuracyM: number } | null; code?: string }): CheckinResult {
  const b = bizById(body.businessId)!;
  const now = new Date();
  const dayStart = startOfLocalDay(now, TZ).getTime();
  const here = x.visits.filter((v) => v.businessId === b.id);
  const lastAnywhere = [...x.visits].reverse().find(() => true);
  const qrValid = body.code ? [codeWindow(), codeWindow() - 1].some((w) => checkinCode(b.id, w) === body.code!.toUpperCase().replace(/[^0-9A-Z]/g, "")) : null;
  const decision = evaluateCheckin(
    {
      now,
      position: body.position,
      clientCapturedAt: null,
      qrValid,
      locations: [{ id: "main", lat: b.lat, lng: b.lng, radiusM: b.geofenceRadiusM }],
      lastHereAt: here.at(-1) ? new Date(here.at(-1)!.at) : null,
      rewardedHereToday: here.filter((v) => v.xp > 0 && v.at >= dayStart).length,
      lastAnywhere: lastAnywhere ? { at: new Date(lastAnywhere.at), lat: bizById(lastAnywhere.businessId)!.lat, lng: bizById(lastAnywhere.businessId)!.lng } : null,
    },
    CFG.checkin,
  );
  if (!decision.ok) {
    getWorld().refused.push({ placeId: b.id, reason: decision.code, at: now.getTime() });
    save();
  }
  if (!decision.ok) return { ok: false, code: decision.code, message: decision.message, status: decision.status, distanceM: decision.distanceM };

  const isFirstVisit = here.length === 0;
  const visitedCats = new Set(x.visits.map((v) => bizById(v.businessId)?.category.slug));
  const isHiddenGem = b.isHiddenGem;
  const xpToday = x.visits.some((v) => v.xp > 0 && v.at >= dayStart);
  const levelBefore = levelForXp(x.totalXp, CFG.levels);
  const ratioBefore = levelProgress(x.totalXp, CFG.levels).ratio;

  // Streak + base XP
  let streak = { current: x.streak.current, advanced: false };
  let awards: { source: string; amount: number; reason: string }[] = [];
  if (decision.xpEligible) {
    const s = advanceStreak(x.streak, localDateKey(now, TZ), CFG.streak.graceDays);
    if (s.advanced) x.streak = { current: s.current, longest: s.longest, lastDate: s.lastDate };
    streak = { current: s.current, advanced: s.advanced };
    awards = computeCheckinXp({ businessName: b.name, categoryName: b.category.name, isFirstVisit, isNewCategory: !visitedCats.has(b.category.slug), isFirstCheckinToday: !xpToday, streakReached: s.advanced ? s.current : null }, CFG.xp);
  }

  // The buddy's ability uses its stage at the start of the visit (as the server does).
  const buddyStageBefore = x.activeKinSlug ? x.kins[x.activeKinSlug]!.stage : 1;

  // Kin
  const def = kinDefForBusiness(b.slug);
  let kinOut: KinGrowth | null = null;
  let collected = false;
  const buddy = x.activeKinSlug ? x.kins[x.activeKinSlug]! : null;
  if (def && isSpeciesObtainable({ isActive: true, availableFrom: def.availableFrom ? new Date(def.availableFrom) : null, availableTo: def.availableTo ? new Date(def.availableTo) : null }, now)) {
    const species = speciesDTO(def.key);
    let k = x.kins[def.key];
    if (!k) {
      k = newKin(def.key);
      x.kins[def.key] = k;
      collected = true;
      if (!x.activeKinSlug) x.activeKinSlug = def.key;
      notify(x, { type: "KIN_COLLECTED", title: `You found ${species.name}!`, body: `A new ${species.rarity.toLowerCase()} Kin joined your collection.`, href: `/kins/${k.id}` });
    }
    kinOut = growKin(x, k, decision.xpEligible ? (isFirstVisit ? CFG.kin.xpFirstVisit : CFG.kin.xpPerVisit) : 0, collected);
  }
  // A buddy without a home of its own grows wherever you take it.
  const buddyOut = decision.xpEligible && buddy && !kinDef(buddy.slug).business ? growKin(x, buddy, CFG.kin.xpPerVisit, false) : null;

  // Buddy ability (bounded by per-visit and daily caps)
  if (decision.xpEligible && x.activeKinSlug) {
    const buddy = x.kins[x.activeKinSlug]!;
    const ability = kinDef(buddy.slug).ability;
    const today = x.ledger.filter((l) => l.source === "KIN_ABILITY" && new Date(l.at).getTime() >= dayStart).reduce((s, l) => s + l.amount, 0);
    const bonus = computeAbilityBonus(ability, { baseXp: sumXp(awards), categorySlug: b.category.slug, isFirstVisit, collectedNewKin: collected, stage: buddyStageBefore, abilityXpToday: today }, CFG.kin);
    if (bonus > 0) awards.push({ source: "KIN_ABILITY", amount: bonus, reason: `${ability.name} · ${speciesDTO(buddy.slug).name}` });
  }

  // A happy buddy, once a day, and a snack with every rewarded visit.
  if (decision.xpEligible && buddy && careDTO(buddy).hearts === MAX_HEARTS && !x.ledger.some((l) => l.source === "KIN_CARE" && new Date(l.at).getTime() >= dayStart)) awards.push({ source: "KIN_CARE", amount: CFG.play.happyBuddyXp, reason: `${speciesDTO(buddy.slug).name} is happy` });
  const snack = decision.xpEligible ? snackFor(b.category.slug) : null;
  if (snack) x.snacks[snack] = Math.min(SNACK_LIMIT, x.snacks[snack] + 1);

  const visitXp = sumXp(awards);
  x.visits.push({ id: uid(), businessId: b.id, at: now.getTime(), xp: visitXp, kinXp: kinOut?.xpGained ?? 0, flags: isHiddenGem ? ["hidden_gem"] : [] });
  const liveEvents = b.events.filter((e) => new Date(e.startsAt) <= now && new Date(e.endsAt) >= now).map((e) => e.id);

  // Quests
  const questsCompleted: { questId: string; title: string }[] = [];
  const questsProgressed: { questId: string; title: string; ratio: number }[] = [];
  if (decision.xpEligible) {
    const ev: QuestEvent = { kind: "checkin", businessId: b.id, category: b.category.slug, city: bizCitySlug(b), isFirstVisit, isHiddenGem, collectedKin: collected, xp: visitXp, eventIds: liveEvents, inSeason: Boolean(currentSeason() && (manageOf(b.id)?.joinsSeason ?? b.inSeason)) };
    for (const { snap: qs, def: qd } of questDefs) {
      const key = `${qs.id}:${periodKeyFor(qd.type as QuestTypeName, now, TZ)}`;
      const cur = x.quests[key] ?? { progress: {}, status: "IN_PROGRESS" as const };
      if (cur.status !== "IN_PROGRESS") continue;
      const r = applyQuestEvent(qd.requirements, cur.progress, ev);
      if (!r.changed) continue;
      x.quests[key] = { progress: r.state, status: r.completed ? "COMPLETED" : "IN_PROGRESS" };
      if (r.completed) {
        questsCompleted.push({ questId: qs.id, title: qs.title });
        notify(x, { type: "QUEST_COMPLETED", title: "Quest complete!", body: `${qs.title}: your prize is waiting.`, href: "/quests" });
      } else questsProgressed.push({ questId: qs.id, title: qs.title, ratio: questRatio(qd.requirements, r.state) });
    }
  }
  const rewardsUnlocked = unlockRewards(x, b.slug);
  const badgesEarned = evaluateBadges(x);
  for (const bg of badgesEarned) if (bg.xpReward) awards.push({ source: "BADGE", amount: bg.xpReward, reason: `Badge · ${bg.name}` });
  const together = decision.xpEligible ? goTogether(x, b) : null;
  if (together?.xp) awards.push({ source: "TOGETHER", amount: together.xp, reason: `Together with ${together.names[0]}` });
  for (const a of awards) addXp(x, a.amount, a.reason, a.source);
  const levelAfter = levelForXp(x.totalXp, CFG.levels);
  if (levelAfter > levelBefore) notify(x, { type: "LEVEL_UP", title: `Level ${levelAfter}!`, body: "You leveled up as an explorer.", href: "/profile" });
  const lp = levelProgress(x.totalXp, CFG.levels);
  save();
  return {
    ok: true, checkInId: uid(), business: { id: b.id, name: b.name, slug: b.slug }, method: decision.method, xpEligible: decision.xpEligible, isFirstVisit,
    awards, xpTotalGained: sumXp(awards), user: { totalXp: x.totalXp, levelBefore, levelAfter, ratio: lp.ratio, ratioBefore, xpToNext: lp.xpToNext },
    kin: kinOut, buddy: buddyOut, snack, together, streak, questsCompleted, questsProgressed, rewardsUnlocked, badgesEarned,
  };
}

function bizCitySlug(b: BusinessDetailDTO) {
  return (snap.meta as { cities: { slug: string; name: string }[] }).cities.find((c) => c.name === b.city)?.slug ?? "";
}

// ─── Quests & rewards views ───────────────────────────────────────────────
function questsView(x: Explorer) {
  const now = new Date();
  return questDefs.map(({ snap: qs, def }) => {
    const periodKey = periodKeyFor(def.type as QuestTypeName, now, TZ);
    const st = x.quests[`${qs.id}:${periodKey}`];
    const progress = st?.progress ?? {};
    const status = st?.status ?? "IN_PROGRESS";
    return {
      ...qs,
      periodKey,
      status,
      ratio: status === "IN_PROGRESS" ? questRatio(def.requirements, progress) : 1,
      requirements: def.requirements.map((r, i) => ({ label: describeRequirement(r), current: progress[String(i)]?.count ?? 0, target: requirementTarget(r) })),
    };
  });
}

function entDTO(e: Ent) {
  const reward = rewardDefs().find((r) => r.dto.id === e.rewardId)!.dto;
  return { ...e, reward };
}

function rewardsView(x: Explorer) {
  const now = Date.now();
  for (const e of x.ents) if (e.status === "UNLOCKED" && e.expiresAt && new Date(e.expiresAt).getTime() < now) e.status = "EXPIRED";
  const visitedBiz = visitedIds(x);
  const locked = rewardDefs()
    .filter((row) => {
      const { def, dto } = row;
      if (!rewardIsLive(row)) return false;
      const bizId = bizBySlug(def.business)!.id;
      if (!(visitedBiz.has(bizId) || (def.kin && x.kins[def.kin]))) return false;
      const cycle = def.resetsKin && def.kin ? (x.kins[def.kin]?.cycle ?? 0) : 0;
      return !x.ents.some((e) => e.rewardId === dto.id && (e.cycle === cycle || e.status === "UNLOCKED"));
    })
    .map(({ def, dto }) => ({ reward: dto, requirement: dto.requirement, progress: requirementProgress(def.requirement as RewardRequirement, eligibilityCtx(x, def)) }));
  return {
    available: x.ents.filter((e) => e.status === "UNLOCKED").map(entDTO).reverse(),
    history: x.ents.filter((e) => e.status !== "UNLOCKED").map(entDTO).reverse(),
    locked,
  };
}

// ─── Router ───────────────────────────────────────────────────────────────
type Body = Record<string, unknown> | undefined;
type Handler = (m: RegExpMatchArray, q: URLSearchParams, body: Body, form?: FormData) => Res | Promise<Res>;
const routes: [string, RegExp, Handler][] = [];
const on = (method: string, pattern: string, h: Handler) => routes.push([method, new RegExp(`^${pattern.replace(/:([a-z]+)/gi, "([^/]+)")}$`), h]);

function requireExplorer(): Explorer | Res {
  const x = currentExplorer();
  return x ?? fail(401, "UNAUTHORIZED", "Please sign in first.");
}
const isRes = (v: unknown): v is Res => typeof v === "object" && v !== null && "status" in v && "body" in v;

// Auth
const DEMO_EMAILS: Record<string, string> = { explorer: "jade", business: "business", admin: "admin" };
on("POST", "/api/auth/demo", (_m, _q, body) => {
  const target = DEMO_EMAILS[String(body?.account)];
  if (!target) return fail(404, "NOT_FOUND", "Demo account not found.");
  getWorld().session = target;
  save();
  return ok({ ok: true, next: target === "business" ? "/business" : target === "admin" ? "/admin" : "/map" });
});
on("POST", "/api/auth/login", (_m, _q, body) => {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const pw = String(body?.password ?? "");
  const w = getWorld();
  if (pw === "explore2026" && email === "owner@moonlight.demo.libo.app") w.session = "business";
  else if (pw === "explore2026" && email === "admin@demo.libo.app") w.session = "admin";
  else {
    const x = Object.values(w.explorers).find((e) => e.email === email && e.password === pw);
    if (!x) return fail(401, "BAD_CREDENTIALS", "That email and password don't match.");
    w.session = x.id;
  }
  save();
  const x = currentExplorer();
  return ok({ ok: true, next: w.session === "business" ? "/business" : w.session === "admin" ? "/admin" : x && !x.profile.onboarded ? "/onboarding" : "/map" });
});
on("POST", "/api/auth/signup", (_m, _q, body) => {
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!/^\S+@\S+\.\S+$/.test(email)) return { status: 422, body: { error: { code: "INVALID", message: "Enter a valid email address.", details: { fields: { email: ["Enter a valid email address."] } } } } };
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return { status: 422, body: { error: { code: "INVALID", message: "Use 8+ characters with letters and numbers.", details: { fields: { password: ["Use 8+ characters with letters and numbers."] } } } } };
  const w = getWorld();
  if (Object.values(w.explorers).some((e) => e.email === email)) return fail(409, "EMAIL_TAKEN", "An account with this email already exists. Try signing in.");
  const x = newExplorer(email, password);
  w.explorers[x.id] = x;
  w.session = x.id;
  save();
  return ok({ ok: true, next: "/onboarding" }, 201);
});
on("POST", "/api/auth/logout", () => {
  getWorld().session = null;
  save();
  return ok({ ok: true });
});
on("POST", "/api/auth/forgot", () => ok({ ok: true }));
on("POST", "/api/auth/resend-verification", () => ok({ ok: true }));
on("POST", "/api/auth/verify", () => ok({ ok: true }));
on("POST", "/api/auth/reset", () => fail(400, "TOKEN_INVALID", "Password reset isn't available in the prototype."));

on("GET", "/api/meta", () => ok({ ...(snap.meta as MetaDTO), season: currentSeason() }));

// Profile
on("GET", "/api/me", () => {
  const w = getWorld();
  if (w.session === "business") return ok({ ...meDTO(w.explorers.jade!), id: "business", email: "owner@moonlight.demo.libo.app", role: "BUSINESS_OWNER", profile: { ...meDTO(w.explorers.jade!).profile, displayName: "Rosa Dizon", username: "rosa_moonlight" }, businesses: snap.myBusinesses.businesses });
  if (w.session === "admin") return ok({ ...meDTO(w.explorers.jade!), id: "admin", email: "admin@demo.libo.app", role: "SUPER_ADMIN", profile: { ...meDTO(w.explorers.jade!).profile, displayName: "LIBO Admin", username: "libo_admin" } });
  const x = requireExplorer();
  return isRes(x) ? x : ok(meDTO(x));
});
on("PATCH", "/api/me", (_m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const { citySlug, ...rest } = (body ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(rest)) {
    if (k in x.profile.privacy) (x.profile.privacy as Record<string, unknown>)[k] = v;
    else if (k in x.profile) (x.profile as Record<string, unknown>)[k] = v;
  }
  if (citySlug !== undefined) x.profile.citySlug = citySlug as string | null;
  save();
  return ok(meDTO(x));
});
on("POST", "/api/onboarding", (_m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const b = body as { displayName: string; username: string; citySlug: string | null; interests: string[]; avatarUrl: string | null; locationEnabled: boolean };
  Object.assign(x.profile, { displayName: b.displayName, username: b.username, citySlug: b.citySlug, interests: b.interests, avatarUrl: b.avatarUrl ?? x.profile.avatarUrl, onboarded: true });
  x.profile.privacy.locationEnabled = b.locationEnabled;
  save();
  return ok({ ok: true, next: "/map" });
});
on("POST", "/api/me/avatar", async (_m, _q, _b, form) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(422, "INVALID", "Choose a photo.");
  const dataUrl = await shrinkImage(file);
  x.profile.avatarUrl = dataUrl;
  save();
  return ok({ avatarUrl: dataUrl });
});
on("GET", "/api/badges", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const s = stats(x);
  return ok({ badges: BADGES.map((b) => ({ slug: b.slug, name: b.name, description: b.description, icon: b.icon, tier: b.tier, earnedAt: x.badges[b.slug] ?? null, progress: badgeProgress(badgeCriteriaSchema.parse(b.criteria), s) })) });
});
on("GET", "/api/activity", () => {
  const x = requireExplorer();
  return isRes(x) ? x : ok({ items: x.ledger.slice(0, 20).map((l) => ({ id: l.id, amount: l.amount, reason: l.reason, source: l.source, createdAt: l.at })) });
});
on("GET", "/api/notifications", () => {
  const x = requireExplorer();
  return isRes(x) ? x : ok({ items: x.notifications, nextCursor: null, unread: x.notifications.filter((n) => !n.readAt).length });
});
on("POST", "/api/notifications", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  for (const n of x.notifications) n.readAt ??= nowIso();
  save();
  return ok({ ok: true });
});
on("GET", "/api/passport", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const first = new Map<string, number>();
  for (const v of x.visits) first.set(v.businessId, Math.min(v.at, first.get(v.businessId) ?? Infinity));
  const places = allPlaces();
  return ok({
    cities: (snap.meta as MetaDTO).cities
      .map((c) => {
        const here = places.filter((b) => b.city === c.name);
        const stamps = here.flatMap((b) => (first.has(b.id) ? [{ slug: b.slug, name: manageOf(b.id)?.name ?? b.name, icon: b.category.icon, color: b.category.color, day: localDateKey(new Date(first.get(b.id)!), TZ) }] : [])).sort((p, q) => p.day.localeCompare(q.day));
        return { slug: c.slug, name: c.name, total: here.length, stamps };
      })
      .filter((c) => c.total > 0)
      .sort((p, q) => q.stamps.length - p.stamps.length || p.name.localeCompare(q.name)),
  });
});
on("GET", "/api/leaderboards", (_m, q) => {
  const x = currentExplorer();
  const board = snap.leaderboards[`${q.get("period") ?? "weekly"}:${q.get("scope") ?? "global"}:${q.get("metric") ?? "xp"}`] ?? { entries: [], me: null };
  const entries = board.entries.map((e) => ({ ...e, isMe: x?.id === "jade" && e.isMe }));
  return ok({ ...board, entries, me: entries.find((e) => e.isMe) ?? null });
});

// Discovery
on("GET", "/api/explore", (_m, q) => {
  const x = currentExplorer();
  const o = origin(q);
  const own = getWorld().places.map((p) => p.detail);
  // Places set up on this phone lead "New", and take their spot by distance in "Near You".
  const items = (s: { key: string; items: BusinessSummaryDTO[] }) => {
    const all = (s.key === "new" || s.key === "near" ? [...own, ...s.items] : s.items).map((b) => summary(b, x, o));
    return s.key === "near" && o ? all.sort((a, b) => a.distanceM! - b.distanceM!) : all;
  };
  return ok({ sections: snap.explore.sections.map((s) => ({ ...s, items: items(s) })), weekend: snap.explore.weekend });
});
on("GET", "/api/businesses/nearby", (_m, q) => {
  const x = currentExplorer();
  const o = origin(q);
  if (!o) return fail(422, "INVALID", "A valid location is required.");
  const radius = Number(q.get("radius") ?? 5000);
  const cats = (q.get("categories") ?? "").split(",").filter(Boolean);
  const flag = (k: string) => q.get(k) === "true" || q.get(k) === "1";
  const items = allPlaces()
    .map((b) => summary(b, x, o))
    .filter((b) => (b.distanceM ?? 0) <= radius)
    .filter((b) => (!cats.length || cats.includes(b.category.slug)) && (!flag("openNow") || b.isOpenNow) && (!flag("rewards") || b.rewardTitle) && (!flag("quests") || b.hasQuest) && (!flag("isNew") || b.isNew) && (!flag("rareKins") || (b.kin && RARITY_ORDER[b.kin.rarity] >= RARITY_ORDER.RARE)))
    .sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
  return ok({ items });
});
const SYN: Record<string, string> = { cafe: "coffee", cafes: "coffee", café: "coffee", cafés: "coffee", restaurant: "food", restaurants: "food", bar: "nightlife", bars: "nightlife", gym: "fitness", arcade: "gaming" };
on("GET", "/api/businesses/search", (_m, q) => {
  const x = currentExplorer();
  const o = origin(q);
  const raw = (q.get("q") ?? "").toLowerCase();
  let text = ` ${raw} `;
  const intents = { rewards: /rewards?/.test(text), rare: /rare\s*kins?/.test(text), open: /open now/.test(text), near: /near me|nearby/.test(text), todo: /things to do/.test(text) };
  text = text.replace(/rare\s*kins?|with rewards?|rewards?|open now|near me|nearby|things to do|places/g, " ");
  const place = text.match(/\s(?:in|at)\s+([a-z\s]+?)\s*$/)?.[1]?.trim() ?? null;
  if (place) text = text.replace(/\s(?:in|at)\s+[a-z\s]+$/, " ");
  const words = text.split(/\s+/).filter(Boolean).map((w) => SYN[w] ?? w);
  const results = allPlaces()
    .map((b) => summary(b, x, o))
    .filter((b) => {
      const d = bizBySlug(b.slug)!;
      const hay = [b.name, b.tagline, b.category.slug, b.category.name, b.neighborhood, b.city, ...d.tags, ...d.cuisine, b.kin?.name, b.rewardTitle].join(" ").toLowerCase();
      return (
        words.every((w) => hay.includes(w)) &&
        (!place || `${b.city} ${b.neighborhood}`.toLowerCase().includes(place)) &&
        (!intents.rewards || b.rewardTitle) &&
        (!intents.rare || (b.kin && RARITY_ORDER[b.kin.rarity] >= RARITY_ORDER.RARE)) &&
        (!intents.open || b.isOpenNow) &&
        (!intents.near || (b.distanceM ?? Infinity) < 5000) &&
        (!intents.todo || ["entertainment", "arts", "nature", "gaming", "family", "travel"].includes(b.category.slug) || d.tags.includes("things to do"))
      );
    })
    .sort((a, b) => (a.distanceM ?? 1e12) - (b.distanceM ?? 1e12));
  return ok({ query: raw, results });
});
on("GET", "/api/search/suggest", (_m, q) => {
  const p = (q.get("q") ?? "").trim().toLowerCase();
  const defaults = [
    { kind: "query", label: "Coffee near me", query: "coffee near me" },
    { kind: "query", label: "Restaurants with rewards", query: "restaurants with rewards" },
    { kind: "query", label: "Rare Kins", query: "rare kins" },
    { kind: "query", label: "Cafés in Daet", query: "cafes in daet" },
    { kind: "query", label: "Things to do", query: "things to do" },
  ];
  if (p.length < 2) return ok({ suggestions: defaults });
  return ok({ suggestions: allPlaces().filter((b) => b.name.toLowerCase().includes(p)).slice(0, 6).map((b) => ({ kind: "place", label: b.name, href: `/place/${b.slug}` })) });
});
on("GET", "/api/businesses/:id", (m, q) => {
  const d = businessDetail(m[1]!, currentExplorer(), origin(q));
  return d ? ok(d) : fail(404, "NOT_FOUND", "That place couldn't be found. It may have wandered off.");
});
on("POST", "/api/businesses/:id/save", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const saved = !x.saved.includes(m[1]!);
  x.saved = saved ? [...x.saved, m[1]!] : x.saved.filter((s) => s !== m[1]);
  save();
  return ok({ saved });
});
on("POST", "/api/events/:id/join", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const going = !x.rsvps.includes(m[1]!);
  x.rsvps = going ? [...x.rsvps, m[1]!] : x.rsvps.filter((r) => r !== m[1]);
  save();
  return ok({ going });
});
on("POST", "/api/reports", () => ok({ ok: true }, 201));

// Core loop
on("POST", "/api/checkins", (_m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const b = body as { businessId: string; position: { lat: number; lng: number; accuracyM: number } | null; code?: string };
  if (!bizById(b.businessId)) return fail(404, "NOT_FOUND", "That place couldn't be found.");
  const r = performCheckin(x, b);
  return ok(r, r.ok ? 201 : 422);
});
on("GET", "/api/kins", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const entries = allSpecies()
    .map((species) => ({ species, owned: x.kins[species.slug] ? kinProgress(x.kins[species.slug]!, x) : null }))
    .sort((a, b) => Number(Boolean(b.owned)) - Number(Boolean(a.owned)) || RARITY_ORDER[a.species.rarity] - RARITY_ORDER[b.species.rarity]);
  return ok({ entries, owned: Object.keys(x.kins).length, total: entries.length });
});
on("GET", "/api/kins/:id", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const k = Object.values(x.kins).find((kk) => kk.id === m[1]);
  if (!k) return fail(404, "NOT_FOUND", "That Kin couldn't be found.");
  const species = speciesDTO(k.slug);
  const bizId = species.business?.id;
  return ok({
    species,
    progress: kinProgress(k, x),
    evolutionRecord: [...(x.cycles[k.slug] ?? [])].reverse(),
    visits: x.visits.filter((v) => v.businessId === bizId).slice(-15).reverse().map((v) => ({ id: v.id, at: new Date(v.at).toISOString(), kinXp: v.kinXp, business: { name: species.business!.name, slug: species.business!.slug } })),
    rewards: rewardDefs().filter((r) => r.def.kin === k.slug && rewardIsLive(r)).map((r) => r.dto),
    care: careDTO(k),
    snacks: x.snacks,
  });
});
on("POST", "/api/kins/:id/care", (m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const k = Object.values(x.kins).find((kk) => kk.id === m[1]);
  if (!k) return fail(404, "NOT_FOUND", "That Kin couldn't be found. It may have wandered off.");
  const now = new Date();
  const before = careState(k);
  let after = pet(before, today(), now);
  if (body?.action === "feed") {
    const snack = body.snack as Snack;
    if (!(x.snacks[snack] > 0)) return fail(409, "NO_SNACK", "You're out of those. Every visit brings a new snack.");
    x.snacks[snack]--;
    after = feed(before, snack, favourite(k.slug), now);
  }
  Object.assign(k, { ...after, heartsAt: after.heartsAt.toISOString() });
  save();
  return ok({ care: careDTO(k), snacks: { ...x.snacks }, learned: trickLearned(before.fed, after.fed) });
});
on("POST", "/api/kins/:id/activate", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const k = Object.values(x.kins).find((kk) => kk.id === m[1]);
  if (!k) return fail(404, "NOT_FOUND", "That Kin couldn't be found.");
  x.activeKinSlug = k.slug;
  save();
  return ok({ ok: true });
});
// Friends
const weekAgo = () => Date.now() - 7 * 86_400_000;
const placesThisWeek = (x: Explorer) => new Set(x.visits.filter((v) => v.at >= weekAgo()).map((v) => v.businessId)).size;
/** Another account on this phone, seen as a friend. */
function asFriend(o: Explorer): FriendDTO {
  const k = o.activeKinSlug ? o.kins[o.activeKinSlug] : null;
  const evo = k && speciesDTO(k.slug).evolutions.find((e) => e.stage === k.stage);
  const last = [...o.visits].reverse().find((v) => localDateKey(new Date(v.at), TZ) < today());
  return {
    id: o.id, username: o.profile.username, displayName: o.profile.displayName, avatarUrl: o.profile.avatarUrl, level: levelForXp(o.totalXp, CFG.levels), buddy: k && evo ? { name: speciesDTO(k.slug).name, artworkKey: evo.artworkKey } : null,
    streak: displayStreak(o.streak, today(), CFG.streak.graceDays), placesThisWeek: o.profile.privacy.shareActivity ? placesThisWeek(o) : null, last: last && o.profile.privacy.shareActivity ? { place: { name: bizById(last.businessId)!.name, slug: bizById(last.businessId)!.slug }, day: localDateKey(new Date(last.at), TZ) } : null, snackSent: false,
  };
}
const asPerson = (f: { id: string; username: string; displayName: string; avatarUrl: string | null }): PersonDTO => ({ id: f.id, username: f.username, displayName: f.displayName, avatarUrl: f.avatarUrl });
/** What a friend code tells another phone running the demo. The real app looks people up on the server. */
interface Card { n: string; l: number; b: string | null; a: string | null; s: number; e: number }

on("GET", "/api/friends", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const friends = x.friends.map((f) => ({ ...(getWorld().explorers[f.id] ? asFriend(getWorld().explorers[f.id]!) : f), snackSent: x.sent[f.id] === today() }));
  return ok({ me: { placesThisWeek: placesThisWeek(x) }, friends: friends.sort((a, b) => (b.placesThisWeek ?? -1) - (a.placesThisWeek ?? -1)), incoming: x.incoming, outgoing: x.outgoing, together: { xp: CFG.play.togetherXp, minutes: CFG.play.togetherWindowMinutes } });
});
on("GET", "/api/friends/code", async () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const me = asFriend(x);
  const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
  const card: Card = { n: me.displayName, l: me.level, b: me.buddy?.name ?? null, a: me.buddy?.artworkKey ?? null, s: me.streak, e: Date.parse(expiresAt) };
  const code = writePass(card);
  return ok({ username: x.profile.username, code: checkinCode(x.id, codeWindow()), expiresAt, qrSvg: await QRCode.toString(`libo://friend/${x.profile.username}?c=${code}`, { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } }) });
});
on("POST", "/api/friends", (_m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const username = String(body?.username ?? "").trim().toLowerCase().replace(/^@/, "");
  if (username === x.profile.username) return fail(422, "INVALID", "That's you! Ask your friend for their code.");
  const friends = (f: FriendDTO) => {
    x.incoming = x.incoming.filter((p) => p.id !== f.id);
    x.outgoing = x.outgoing.filter((p) => p.id !== f.id);
    if (!x.friends.some((o) => o.id === f.id)) x.friends.push(f);
    save();
    return ok({ status: "friends", person: asPerson(f) }, 201);
  };
  const known = x.friends.find((f) => f.username === username);
  if (known) return ok({ status: "friends", person: asPerson(known) }, 201);
  const local = Object.values(getWorld().explorers).find((o) => o.profile.username === username);
  if (body?.code) {
    const card = readPass<Card>(String(body.code));
    if (!card || card.e < Date.now()) return fail(409, "CODE_EXPIRED", "That code is too old. Ask your friend to open it again.");
    if (local && !local.friends.some((f) => f.id === x.id)) local.friends.push(asFriend(x));
    return friends(local ? asFriend(local) : { id: `phone-${username}`, username, displayName: card.n, avatarUrl: null, level: card.l, buddy: card.b && card.a ? { name: card.b, artworkKey: card.a } : null, streak: card.s, placesThisWeek: null, last: null, snackSent: false });
  }
  const asked = x.incoming.find((p) => p.username === username);
  if (asked) return friends(strangerAsFriend(asked));
  const person = local ? asPerson(asFriend(local)) : Object.values(snap.leaderboards).flatMap((b) => b.entries).filter((e) => e.username === username).map((e) => asPerson({ ...e, id: e.userId }))[0];
  if (!person) return fail(404, "NOT_FOUND", "We couldn't find anyone with that username. Check the spelling.");
  if (!x.outgoing.some((p) => p.id === person.id)) x.outgoing.push(person);
  if (local && !local.incoming.some((p) => p.id === x.id)) {
    local.incoming.push(asPerson(asFriend(x)));
    notify(local, { type: "FRIEND_ACTIVITY", title: `${x.profile.displayName} wants to be friends`, body: "Open Friends to answer.", href: "/friends" });
  }
  save();
  return ok({ status: "asked", person }, 201);
});
/** Someone from the captured demo world who isn't a friend yet. */
function strangerAsFriend(p: PersonDTO): FriendDTO {
  const e = Object.values(snap.leaderboards).flatMap((b) => b.entries).find((o) => o.userId === p.id);
  return { ...p, level: e?.level ?? 1, buddy: null, streak: 0, placesThisWeek: null, last: null, snackSent: false };
}
on("POST", "/api/friends/:id", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const p = x.incoming.find((o) => o.id === m[1]);
  if (!p) return fail(404, "NOT_FOUND", "That request couldn't be found. It may have wandered off.");
  const local = getWorld().explorers[p.id];
  x.incoming = x.incoming.filter((o) => o.id !== p.id);
  x.friends.push(local ? asFriend(local) : strangerAsFriend(p));
  if (local) {
    local.outgoing = local.outgoing.filter((o) => o.id !== x.id);
    local.friends.push(asFriend(x));
    notify(local, { type: "FRIEND_ACTIVITY", title: `You and ${x.profile.displayName} are friends`, body: "Check in at the same place and you both get extra XP.", href: "/friends" });
  }
  save();
  return ok({ ok: true });
});
on("DELETE", "/api/friends/:id", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const without = <P extends { id: string }>(list: P[], id: string) => list.filter((o) => o.id !== id);
  Object.assign(x, { friends: without(x.friends, m[1]!), incoming: without(x.incoming, m[1]!), outgoing: without(x.outgoing, m[1]!) });
  const local = getWorld().explorers[m[1]!];
  if (local) Object.assign(local, { friends: without(local.friends, x.id), incoming: without(local.incoming, x.id), outgoing: without(local.outgoing, x.id) });
  save();
  return ok({ ok: true });
});
on("POST", "/api/friends/:id/snack", (m, _q, body) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const f = x.friends.find((o) => o.id === m[1]);
  const snack = body?.snack as Snack;
  if (!f) return fail(403, "NOT_FRIENDS", "You can only send snacks to friends.");
  if (x.sent[f.id] === today()) return fail(409, "ALREADY_SENT", "You already sent them a snack today.");
  if (!(x.snacks[snack] > 0)) return fail(409, "NO_SNACK", "You're out of those. Every visit brings a new snack.");
  x.snacks[snack]--;
  x.sent[f.id] = today();
  const local = getWorld().explorers[f.id];
  if (local) {
    local.snacks[snack] = Math.min(SNACK_LIMIT, local.snacks[snack] + 1);
    notify(local, { type: "FRIEND_ACTIVITY", title: `${x.profile.displayName} sent you a snack`, body: "It's in your bag. Your Kin will love it.", href: "/kins" });
  }
  save();
  return ok({ ok: true }, 201);
});

on("GET", "/api/quests", () => {
  const x = requireExplorer();
  return isRes(x) ? x : ok({ quests: questsView(x) });
});
on("POST", "/api/quests/:id/claim", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const q = questDefs.find((d) => d.snap.id === m[1]);
  if (!q) return fail(404, "NOT_FOUND", "That quest couldn't be found.");
  const key = `${q.snap.id}:${periodKeyFor(q.def.type as QuestTypeName, new Date(), TZ)}`;
  const st = x.quests[key];
  if (st?.status === "CLAIMED") return fail(409, "ALREADY_CLAIMED", "You already took this quest's prize.");
  if (st?.status !== "COMPLETED") return fail(409, "NOT_COMPLETE", "Finish the quest first. You're getting close!");
  st.status = "CLAIMED";
  const levelBefore = levelForXp(x.totalXp, CFG.levels);
  const xp = q.def.reward.xp ?? 0;
  addXp(x, xp, `Quest · ${q.snap.title}`, "QUEST");
  let kinGranted: string | null = null;
  if (q.def.reward.kinKey && !x.kins[q.def.reward.kinKey]) {
    const s = speciesDTO(q.def.reward.kinKey);
    x.kins[s.slug] = newKin(s.slug);
    kinGranted = s.name;
    notify(x, { type: "KIN_COLLECTED", title: `${s.name} joined you!`, body: `It came with your quest: ${q.snap.title}.`, href: "/kins" });
  }
  const rewardsUnlocked = unlockRewards(x);
  evaluateBadges(x);
  const levelAfter = levelForXp(x.totalXp, CFG.levels);
  if (levelAfter > levelBefore) notify(x, { type: "LEVEL_UP", title: `Level ${levelAfter}!`, body: "You leveled up as an explorer.", href: "/profile" });
  save();
  return ok({ questId: q.snap.id, xp, totalXp: x.totalXp, levelBefore, levelAfter, rewardsUnlocked, kinGranted });
});
on("GET", "/api/rewards", () => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const v = rewardsView(x);
  save();
  return ok(v);
});
on("POST", "/api/rewards/:id/redeem", async (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const ent = x.ents.find((e) => e.id === m[1]);
  if (!ent || ent.status !== "UNLOCKED") return fail(409, "NOT_REDEEMABLE", "This reward has already been used or has expired.");
  for (const r of x.reds) if (r.entId === ent.id && r.status === "PENDING") r.status = "CANCELLED";
  const A = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  const code = Array.from({ length: 6 }, () => A[Math.floor(Math.random() * A.length)]).join("");
  const red = { id: uid(), entId: ent.id, code, status: "PENDING" as const, expiresAt: Date.now() + 10 * 60_000 };
  x.reds.push(red);
  save();
  const dto = entDTO(ent).reward;
  const kin = dto.resetsKin && dto.kin ? { k: dto.kin.name, c: ent.cycle + 1 } : { k: null, c: 0 };
  const pass = writePass({ p: dto.business?.slug ?? "", t: dto.title, n: x.profile.displayName, e: red.expiresAt, ...kin });
  const qrSvg = await QRCode.toString(`libo://redeem/${red.id}.${pass}`, { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } });
  return ok({ redemptionId: red.id, code, expiresAt: new Date(red.expiresAt).toISOString(), qrSvg, rewardTitle: dto.title, businessName: dto.business?.name ?? null }, 201);
});
on("GET", "/api/redemptions/:id", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const r = x.reds.find((rr) => rr.id === m[1]);
  if (!r) return fail(404, "NOT_FOUND", "That redemption couldn't be found.");
  return ok({ status: r.status === "PENDING" && r.expiresAt < Date.now() ? "EXPIRED" : r.status, verifiedAt: r.verifiedAt ?? null });
});

// Business: Moonlight Café, plus any place set up on this phone
const isBusiness = () => getWorld().session === "business" || getWorld().session === "admin";
const notStaff = () => fail(403, "FORBIDDEN", "You don't have access to that.");
/** Runs `h` with the owner's record of the place in the address, or says no. */
const forOwner = (h: (place: ManageDTO, m: RegExpMatchArray, q: URLSearchParams, body: Body, form?: FormData) => Res | Promise<Res>): Handler => (m, q, body, form) => {
  const place = isBusiness() ? manageOf(m[1]!) : undefined;
  return place ? h(place, m, q, body, form) : notStaff();
};
const asDTO = (r: ManageDTO["rewards"][number], place: BusinessDetailDTO, kin: DemoKin | null): RewardDTO => ({
  id: r.id, title: r.title, description: r.description, terms: r.terms, requirement: describeRequirementShort(r.requirement as RewardRequirement), imageUrl: null, expiresAt: null, remaining: r.inventory === null ? null : r.inventory - r.redeemedCount,
  business: { id: place.id, slug: place.slug, name: place.name }, kin: r.requirement.type === "kin_level" && kin ? { slug: kin.key, name: kin.name } : null, resetsKin: r.resetsKin,
});
function addReward(placeId: string, input: { title: string; description: string; terms: string; requirement: { type: string; level?: number; count?: number }; inventory: number | null; costCents?: number | null; validityDays: number | null }) {
  const place = bizById(placeId)!;
  const kin = kinDefForBusiness(place.slug);
  const row: ManageDTO["rewards"][number] = { id: uid(), title: input.title, description: input.description, terms: input.terms, requirement: input.requirement, inventory: input.inventory, costCents: input.costCents ?? null, redeemedCount: 0, isActive: true, resetsKin: input.requirement.type === "kin_level" && (input.requirement.level ?? 0) >= (kin?.maxLevel ?? 10), expiresAt: null };
  manageOf(placeId)!.rewards.unshift(row);
  getWorld().rewards.push({
    def: { key: row.id, business: place.slug, title: row.title, description: row.description, terms: row.terms, requirement: row.requirement as RewardRequirement, kin: row.requirement.type === "kin_level" ? kin?.key : undefined, resetsKin: row.resetsKin, inventory: row.inventory, validityDays: input.validityDays },
    dto: asDTO(row, place, kin),
  });
}

on("GET", "/api/businesses", () => (isBusiness() ? ok({ businesses: [...snap.myBusinesses.businesses, ...getWorld().places.map(({ manage: p }) => ({ id: p.id, slug: p.slug, name: p.name, status: p.status, publishedAt: p.publishedAt }))] }) : ok({ businesses: [] })));

/** "Put your place on the map", for real, on this phone. The real app has a person check each place first; the demo says yes straight away. */
on("POST", "/api/businesses", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const b = body as { name: string; categorySlug: string; citySlug: string; neighborhoodSlug: string | null; address: string; lat: number; lng: number; phone: string; email: string; avgSpendCents: number | null; kin?: { templateKey: string; name: string }; reward?: { title: string; after: number | "kin"; inventory: number | null; costCents: number | null } };
  const meta = snap.meta as MetaDTO;
  const category = meta.categories.find((c) => c.slug === b.categorySlug);
  const city = meta.cities.find((c) => c.slug === b.citySlug);
  if (!category || !city || String(b.name ?? "").trim().length < 2) return fail(422, "INVALID", "Choose a valid category and city.");
  const id = uid();
  const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  const base = plain(b.name) || "place";
  let slug = base;
  for (let i = 2; bizBySlug(slug); i++) slug = `${base}-${i}`;
  const t = b.kin && getTemplate(b.kin.templateKey);
  const kin: DemoKin | null = t && b.kin ? { key: `${plain(b.kin.name)}-${slug}`, name: b.kin.name, title: `${b.name}'s Kin`, rarity: "COMMON", category: category.slug, business: slug, personality: t.personality, lore: `Lives at ${b.name} and greets every explorer who walks in.`, ability: t.ability, maxLevel: 10, art: t.art, templateKey: t.key, stages: t.stages } : null;
  const evolutions = kin ? kin.stages.map((st, i) => ({ stage: i + 1, name: st.name, minLevel: st.minLevel, description: st.description, artworkKey: `${kin.art}-${i + 1}` })) : [];
  const species: KinSpeciesDTO | null = kin ? ({ id: uid(), slug: kin.key, name: kin.name, title: kin.title, rarity: "COMMON", personality: kin.personality, lore: kin.lore, maxLevel: 10, ability: kin.ability, evolutions, business: { id, slug, name: b.name }, category: category.name } as unknown as KinSpeciesDTO) : null;
  const hood = city.neighborhoods.find((n) => n.slug === b.neighborhoodSlug)?.name ?? null;
  const description = `${b.name} is on LIBO in ${city.name}. Drop by, check in and see who lives here.`;
  const detail: BusinessDetailDTO = {
    id, slug, name: b.name, tagline: null, category, neighborhood: hood, city: city.name, lat: b.lat, lng: b.lng, distanceM: null, rating: null, reviewCount: 0, coverUrl: null, thumbUrl: null, priceLevel: 1,
    kin: kin ? { slug: kin.key, name: kin.name, rarity: "COMMON", artworkKey: evolutions[0]!.artworkKey } : null, rewardTitle: b.reward?.title ?? null, hasQuest: false, hasEvent: false, isNew: true, isHiddenGem: false, isOpenNow: true, visited: false, inSeason: true,
    description, address: b.address, phone: b.phone, website: null, email: null, socialLinks: {}, cuisine: [], tags: [], logoUrl: null, media: [], hours: [], menu: [], kinSpecies: species, rewards: [], quests: [], events: [], reviews: [], geofenceRadiusM: 80, me: null,
  };
  const manage: ManageDTO = {
    id, slug, name: b.name, tagline: null, description, status: "VERIFIED", statusReason: null, publishedAt: nowIso(), phone: b.phone, website: null, email: b.email, priceLevel: 1, avgSpendCents: b.avgSpendCents, joinsSeason: true, tags: [], cuisine: [], socialLinks: {},
    category: { name: category.name, slug: category.slug }, city: { name: city.name }, neighborhood: hood ? { name: hood } : null, locations: [{ id: uid(), address: b.address, lat: b.lat, lng: b.lng, radiusM: 80 }], hours: [], media: [],
    kinSpecies: kin && species ? [{ id: species.id, name: kin.name, personality: kin.personality, lore: kin.lore, rarity: "COMMON", templateKey: kin.templateKey ?? null, maxLevel: 10, evolutions, _count: { userKins: 0 } }] : [], rewards: [], quests: [], events: [],
  };
  getWorld().places.push({ detail, manage, kin });
  if (b.reward) {
    const byKin = b.reward.after === "kin" && kin;
    const visits = byKin ? visitsToKinLevel(10) : Number(b.reward.after) || 1;
    addReward(id, { title: b.reward.title, description: byKin ? `Raise ${kin.name} to its last form at ${b.name}. That takes about ${visits} visits.` : `Yours after ${visits} visit${visits === 1 ? "" : "s"} to ${b.name}.`, terms: "One each time you earn it. Show the code at the counter.", requirement: byKin ? { type: "kin_level", level: 10 } : { type: "visits", count: visits }, inventory: b.reward.inventory, costCents: b.reward.costCents, validityDays: 30 });
  }
  save();
  return ok({ id, slug, status: "VERIFIED" }, 201);
});

on("GET", "/api/businesses/:id/manage", forOwner((place) => ok(place)));
on("GET", "/api/businesses/:id/report", forOwner((place, _m, q) => ok(weekReport(place.id, Math.max(0, Number(q.get("weeksAgo")) || 0)))));
on("GET", "/api/businesses/:id/analytics", forOwner((place, _m, q) => {
  const captured = place.id === getWorld().manage.id;
  const days = Number(q.get("days") ?? 30);
  if (captured) return ok(snap.analytics[String(days)] ?? snap.analytics["30"]);
  const visits = Object.values(getWorld().explorers).flatMap((x) => x.visits.filter((v) => v.businessId === place.id).map((v) => ({ who: x.id, at: v.at })));
  const people = new Set(visits.map((v) => v.who));
  const series = Array.from({ length: days }, (_, i) => localDateKey(new Date(Date.now() - (days - 1 - i) * 86_400_000), TZ)).map((date) => {
    const on = visits.filter((v) => localDateKey(new Date(v.at), TZ) === date);
    return { date, checkins: on.length, unique: new Set(on.map((v) => v.who)).size };
  });
  const totals = { profileViews: 0, mapImpressions: 0, discoveries: people.size, checkins: visits.length, uniqueVisitors: people.size, repeatVisitors: [...people].filter((p) => visits.filter((v) => v.who === p).length > 1).length, kinInteractions: visits.length, kinCollectors: people.size, rewardsUnlocked: 0, rewardsRedeemed: place.rewards.reduce((s, r) => s + r.redeemedCount, 0), questsCompleted: 0, eventParticipation: 0 };
  return ok({ days, totals, series });
}));
on("GET", "/api/businesses/:id/redemptions", forOwner((place) => ok({ items: getWorld().bizRedemptions.filter((r) => (r.placeId ?? getWorld().manage.id) === place.id) })));
on("GET", "/api/businesses/:id/checkin-code", forOwner(async (place) => {
  const w = codeWindow();
  const code = checkinCode(place.id, w);
  const qrSvg = await QRCode.toString(`libo://checkin/${place.slug}?c=${code}`, { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } });
  return ok({ code, expiresAt: new Date((w + 1) * CFG.checkin.qrWindowSeconds * 1000).toISOString(), qrSvg, name: place.name });
}));

/** Completes one redemption on this phone: the reward is used, its count goes up and a finished Kin starts over. */
function complete(x: Explorer, red: Explorer["reds"][number]) {
  const w = getWorld();
  const ent = x.ents.find((e) => e.id === red.entId)!;
  const rd = rewardDefs().find((r) => r.dto.id === ent.rewardId)!;
  red.status = "REDEEMED";
  red.verifiedAt = nowIso();
  ent.status = "REDEEMED";
  ent.redeemedAt = nowIso();
  const placeId = rd.dto.business!.id;
  const row = manageOf(placeId)?.rewards.find((r) => r.id === rd.dto.id);
  if (row) row.redeemedCount++;
  let kinReset: { name: string; cycle: number } | null = null;
  if (rd.def.resetsKin && rd.def.kin && x.kins[rd.def.kin]) {
    const k = x.kins[rd.def.kin]!;
    const cycle = k.cycle + 1;
    (x.cycles[k.slug] ??= []).push({ cycle, completedAt: nowIso(), visits: k.visits });
    Object.assign(k, { level: 1, xp: 0, stage: 1, cycle, visits: 0, status: "ACTIVE" });
    kinReset = { name: speciesDTO(k.slug).name, cycle };
  }
  notify(x, { type: "REWARD_REDEEMED", title: "Enjoy your reward!", body: kinReset ? `${rd.dto.title}. ${kinReset.name} is starting journey #${kinReset.cycle + 1}.` : rd.dto.title, href: "/rewards" });
  evaluateBadges(x);
  w.bizRedemptions.unshift({ id: red.id, reward: rd.dto.title, explorer: x.profile.displayName, at: nowIso(), placeId });
  save();
  return { redemptionId: red.id, rewardTitle: rd.dto.title, explorer: x.profile.displayName, kinReset };
}

/** The customer's side of a demo on two phones: their phone can't hear the café's, so they confirm it themselves. */
export function confirmMyRedemption(): boolean {
  const x = currentExplorer();
  const red = x && [...x.reds].reverse().find((r) => r.status === "PENDING" && r.expiresAt > Date.now());
  if (!x || !red) return false;
  complete(x, red);
  return true;
}
export const hasOpenRedemption = () => Boolean(currentExplorer()?.reds.some((r) => r.status === "PENDING" && r.expiresAt > Date.now()));

on("POST", "/api/businesses/:id/redemptions/verify", forOwner((place, _m, _q, body) => {
  const w = getWorld();
  const [redId, payload] = String(body?.token ?? "").split(".");
  const code = String(body?.code ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  for (const x of Object.values(w.explorers)) {
    for (const red of [...x.reds].reverse()) {
      if (redId ? red.id !== redId : red.code !== code) continue;
      const ent = x.ents.find((e) => e.id === red.entId)!;
      if (rewardDefs().find((r) => r.dto.id === ent.rewardId)?.dto.business?.id !== place.id) continue;
      if (red.status === "REDEEMED") return fail(409, "ALREADY_REDEEMED", "This reward was already redeemed.");
      if (red.status !== "PENDING") return fail(409, "CODE_INVALID", "This code is no longer valid. Ask your customer to open the reward again.");
      if (red.expiresAt < Date.now()) return fail(409, "CODE_EXPIRED", "This code is too old. Ask your customer to open the reward again.");
      return ok(complete(x, red));
    }
  }
  // From another phone running the demo: the code carries what this phone needs to know.
  const far = payload ? readPass(payload) : null;
  if (redId && far && far.p === place.slug) {
    if (w.scanned.includes(redId)) return fail(409, "ALREADY_REDEEMED", "This reward was already redeemed.");
    if (far.e < Date.now()) return fail(409, "CODE_EXPIRED", "This code is too old. Ask your customer to open the reward again.");
    w.scanned.push(redId);
    const row = place.rewards.find((r) => r.title === far.t);
    if (row) row.redeemedCount++;
    w.bizRedemptions.unshift({ id: redId, reward: far.t, explorer: far.n, at: nowIso(), placeId: place.id });
    save();
    return ok({ redemptionId: redId, rewardTitle: far.t, explorer: far.n, kinReset: far.k ? { name: far.k, cycle: far.c } : null });
  }
  return fail(404, "CODE_NOT_FOUND", "We can't find that code. Ask your customer to open the reward again.");
}));

on("PATCH", "/api/businesses/:id", forOwner((place, _m, _q, body) => {
  const { publish: _p, ...fields } = (body ?? {}) as Record<string, unknown>;
  Object.assign(place, fields);
  save();
  return ok({ ok: true });
}));
on("POST", "/api/businesses/:id/rewards", forOwner((place, _m, _q, body) => {
  addReward(place.id, body as Parameters<typeof addReward>[1]);
  save();
  return ok({ ok: true }, 201);
}));
on("PATCH", "/api/businesses/:id/rewards/:rid", forOwner((place, m, _q, body) => {
  const r = place.rewards.find((rr) => rr.id === m[2]);
  if (r) r.isActive = Boolean(body?.isActive);
  save();
  return ok({ ok: true });
}));
on("POST", "/api/businesses/:id/quests", forOwner((place, _m, _q, body) => {
  const b = body as { title: string; description: string; visits: number; rewardXp: number; endsAt: string | null };
  place.quests.unshift({ id: uid(), title: b.title, description: b.description, requirements: [{ count: b.visits }], reward: { xp: b.rewardXp }, endsAt: b.endsAt, isActive: true });
  save();
  return ok({ ok: true }, 201);
}));
on("POST", "/api/businesses/:id/events", forOwner((place, _m, _q, body) => {
  const b = body as { name: string; startsAt: string; endsAt: string; capacity: number | null };
  place.events.unshift({ id: uid(), name: b.name, startsAt: b.startsAt, endsAt: b.endsAt, capacity: b.capacity, _count: { participations: 0 } });
  save();
  return ok({ ok: true }, 201);
}));
on("PUT", "/api/businesses/:id/kin", forOwner((place, _m, _q, body) => {
  const b = body as { name: string; personality: string; lore: string };
  const words = { name: b.name, personality: b.personality, lore: b.lore };
  if (place.kinSpecies[0]) Object.assign(place.kinSpecies[0], words);
  const own = getWorld().places.find((p) => p.manage === place);
  if (own?.kin) Object.assign(own.kin, words);
  if (own?.detail.kinSpecies) Object.assign(own.detail.kinSpecies, words);
  if (own?.detail.kin) own.detail.kin.name = b.name;
  save();
  return ok({ ok: true });
}));
on("POST", "/api/businesses/:id/media", forOwner(async (place, _m, _q, _b, form) => {
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(422, "INVALID", "Choose an image to upload.");
  const url = await shrinkImage(file, 900);
  const kind = String(form?.get("kind") ?? "GALLERY");
  if (kind === "COVER" || kind === "LOGO") place.media = place.media.filter((x) => x.kind !== kind);
  place.media.push({ id: uid(), kind, url, thumbnailUrl: url, alt: String(form?.get("alt") ?? "photo") });
  save();
  return ok({ ok: true }, 201);
}));
on("DELETE", "/api/businesses/:id/media", forOwner((place, _m, q) => {
  place.media = place.media.filter((x) => x.id !== q.get("mediaId"));
  save();
  return ok({ ok: true });
}));

// Admin (read-only demo data)
const isAdmin = () => getWorld().session === "admin";
on("GET", "/api/admin/overview", () => (isAdmin() ? ok(snap.admin.overview) : notStaff()));
on("GET", "/api/admin/config", () => (isAdmin() ? ok(snap.admin.config) : notStaff()));
on("PATCH", "/api/admin/config", () => (isAdmin() ? ok(snap.admin.config) : notStaff()));
on("GET", "/api/admin/reports", () => (isAdmin() ? ok(snap.admin.reports) : notStaff()));
on("PATCH", "/api/admin/reports/:id", () => (isAdmin() ? ok({ ok: true }) : notStaff()));
on("GET", "/api/admin/businesses", (_m, q) => (isAdmin() ? ok(snap.admin.businesses[q.get("status") ?? "PENDING"] ?? { items: [] }) : notStaff()));
on("PATCH", "/api/admin/businesses/:id/status", () => (isAdmin() ? ok({ ok: true }) : notStaff()));

// ─── Entry point ──────────────────────────────────────────────────────────
export async function handle(method: string, path: string, q: URLSearchParams, body: unknown, form?: FormData): Promise<Res> {
  for (const [m, re, h] of routes) {
    if (m !== method) continue;
    const match = path.match(re);
    if (match) {
      try {
        return await h(match, q, body as Body, form);
      } catch (e) {
        console.error("[prototype backend]", method, path, e);
        return fail(500, "INTERNAL", "Something went wrong on our side. Please try again.");
      }
    }
  }
  return fail(404, "NOT_FOUND", `${method} ${path} isn't available in the prototype.`);
}

/** Downscale an uploaded image to a small JPEG data URL so it fits in on-device storage. */
async function shrinkImage(file: File, max = 320): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
