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
  displayStreak,
  evaluateCheckin,
  explorerTitle,
  haversineM,
  isBadgeEarned,
  isOpenAt,
  isSpeciesObtainable,
  kinLevelProgress,
  levelForXp,
  levelProgress,
  localDateKey,
  localDayOfWeek,
  meetsRequirement,
  periodKeyFor,
  questRatio,
  requirementProgress,
  requirementTarget,
  startOfLocalDay,
  sumXp,
  RARITY_ORDER,
  type ExplorerStats,
  type QuestEvent,
  type QuestTypeName,
  type RarityName,
  type RewardRequirement,
} from "@/lib/game";
import { BADGES, KINS } from "../../../prisma/seed-data/content";
import type { BusinessDetailDTO, BusinessSummaryDTO, MeDTO } from "@/types/dto";
import type { CheckinResult, CheckinSuccess } from "@/types/checkin";
import {
  MOONLIGHT_SLUG, bizById, bizBySlug, currentExplorer, getWorld, kinDefForBusiness, newExplorer, questDefs, rewardDefs, save, snap, speciesDTO, uid,
  type Ent, type Explorer, type KinState, type Notif,
} from "./state";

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
    isOpenNow: detail ? isOpenAt(detail.hours, new Date(), TZ) : b.isOpenNow,
  };
}

function kinProgress(k: KinState, x: Explorer) {
  const def = KINS.find((d) => d.key === k.slug)!;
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
    kinRarities: Object.keys(x.kins).map((s) => KINS.find((k) => k.key === s)!.rarity as RarityName),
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

function eligibilityCtx(x: Explorer, def: (typeof rewardDefs)[number]["def"]) {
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

function remaining(rewardId: string) {
  const dto = rewardDefs.find((r) => r.dto.id === rewardId)?.dto;
  return dto?.remaining ?? null;
}

function unlockRewards(x: Explorer, bizSlug?: string) {
  const unlocked: { userRewardId: string; rewardId: string; title: string; businessName: string | null }[] = [];
  for (const { def, dto } of rewardDefs) {
    if (bizSlug && def.business !== bizSlug) continue;
    if (remaining(dto.id) === 0) continue;
    const kin = def.kin ? x.kins[def.kin] : undefined;
    if (def.resetsKin && !kin) continue;
    const cycle = def.resetsKin ? kin!.cycle : 0;
    if (x.ents.some((e) => e.rewardId === dto.id && e.cycle === cycle)) continue;
    if (!meetsRequirement(def.requirement as RewardRequirement, eligibilityCtx(x, def))) continue;
    const ent: Ent = { id: uid(), rewardId: dto.id, status: "UNLOCKED", cycle, unlockedAt: nowIso(), expiresAt: def.validityDays ? new Date(Date.now() + def.validityDays * 86_400_000).toISOString() : null, redeemedAt: null };
    x.ents.push(ent);
    unlocked.push({ userRewardId: ent.id, rewardId: dto.id, title: dto.title, businessName: dto.business?.name ?? null });
    notify(x, { type: "REWARD_UNLOCKED", title: "Reward unlocked!", body: `${dto.title} at ${dto.business?.name}`, href: "/rewards" });
  }
  return unlocked;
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
    activeKin: ak && akSpecies && akEvo ? { id: ak.id, name: akSpecies.name, stageName: akEvo.name, artworkKey: akEvo.artworkKey, level: ak.level, rarity: akSpecies.rarity } : null,
    stats: { placesVisited: s.distinctBusinesses, kinsCollected: Object.keys(x.kins).length, badges: Object.keys(x.badges).length, rewardsRedeemed: s.rewardsRedeemed, checkins: s.checkins, neighborhoods: s.neighborhoods, followers: x.isDemo ? 3 : 0, following: x.isDemo ? 2 : 0 },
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
  const managed = b.slug === MOONLIGHT_SLUG ? (getWorld().manage as unknown as { name: string; tagline: string | null; description: string }) : null;
  return {
    ...b,
    ...base,
    ...(managed ? { name: managed.name, tagline: managed.tagline, description: managed.description } : {}),
    events: b.events.map((e) => ({ ...e, going: e.going + (x?.rsvps.includes(e.id) ? 1 : 0) })),
    rewards: b.rewards.map((r) => r),
    me,
  };
}

// ─── Check-in ─────────────────────────────────────────────────────────────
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
  let kinOut: CheckinSuccess["kin"] = null;
  let collected = false;
  if (def && isSpeciesObtainable({ isActive: true, availableFrom: def.availableFrom ? new Date(def.availableFrom) : null, availableTo: def.availableTo ? new Date(def.availableTo) : null }, now)) {
    const species = speciesDTO(def.key);
    let k = x.kins[def.key];
    if (!k) {
      k = { id: uid(), slug: def.key, level: 1, xp: 0, stage: 1, cycle: 0, status: "ACTIVE", visits: 0, obtainedAt: nowIso() };
      x.kins[def.key] = k;
      collected = true;
      if (!x.activeKinSlug) x.activeKinSlug = def.key;
      notify(x, { type: "KIN_COLLECTED", title: `You found ${species.name}!`, body: `A new ${species.rarity.toLowerCase()} Kin joined your collection.`, href: `/kins/${k.id}` });
    }
    const stages = species.evolutions.map((e) => ({ stage: e.stage, minLevel: e.minLevel, name: e.name }));
    const gained = decision.xpEligible ? (isFirstVisit ? CFG.kin.xpFirstVisit : CFG.kin.xpPerVisit) : 0;
    const p = applyKinXp({ xp: k.xp, level: k.level, stage: k.stage }, gained, def.maxLevel, stages, CFG.kin);
    const kinRatioBefore = collected ? 0 : kinLevelProgress(k.xp, k.level, def.maxLevel, CFG.kin).ratio;
    Object.assign(k, { xp: p.xpAfter, level: p.levelAfter, stage: p.stageAfter, visits: k.visits + (decision.xpEligible ? 1 : 0), ...(p.reachedMax ? { status: "MAXED" } : {}) });
    const evoAfter = species.evolutions.find((e) => e.stage === p.stageAfter)!;
    const evoBefore = species.evolutions.find((e) => e.stage === p.stageBefore)!;
    if (p.leveledUp) notify(x, { type: "KIN_LEVEL_UP", title: `${species.name} reached level ${p.levelAfter}`, body: p.reachedMax ? "Max level! A reward is waiting." : "Keep visiting to grow your bond.", href: `/kins/${k.id}` });
    if (p.evolved) notify(x, { type: "KIN_EVOLVED", title: "Your Kin evolved!", body: `${evoBefore.name} became ${evoAfter.name}.`, href: `/kins/${k.id}` });
    kinOut = {
      userKinId: k.id, speciesName: species.name, speciesSlug: species.slug, rarity: species.rarity, collected, xpGained: p.applied,
      levelBefore: p.levelBefore, levelAfter: p.levelAfter, stageBefore: p.stageBefore, stageAfter: p.stageAfter, stageName: evoAfter.name,
      artworkKey: evoAfter.artworkKey, previousArtworkKey: evoBefore.artworkKey, evolved: p.evolved, reachedMax: p.reachedMax, maxLevel: def.maxLevel,
      ratio: kinLevelProgress(p.xpAfter, p.levelAfter, def.maxLevel, CFG.kin).ratio, ratioBefore: kinRatioBefore,
    };
  }

  // Buddy ability (bounded by per-visit and daily caps)
  if (decision.xpEligible && x.activeKinSlug) {
    const buddy = x.kins[x.activeKinSlug]!;
    const ability = KINS.find((k) => k.key === buddy.slug)!.ability;
    const today = x.ledger.filter((l) => l.source === "KIN_ABILITY" && new Date(l.at).getTime() >= dayStart).reduce((s, l) => s + l.amount, 0);
    const bonus = computeAbilityBonus(ability, { baseXp: sumXp(awards), categorySlug: b.category.slug, isFirstVisit, collectedNewKin: collected, stage: buddyStageBefore, abilityXpToday: today }, CFG.kin);
    if (bonus > 0) awards.push({ source: "KIN_ABILITY", amount: bonus, reason: `${ability.name} · ${speciesDTO(buddy.slug).name}` });
  }

  const visitXp = sumXp(awards);
  x.visits.push({ id: uid(), businessId: b.id, at: now.getTime(), xp: visitXp, kinXp: kinOut?.xpGained ?? 0, flags: isHiddenGem ? ["hidden_gem"] : [] });
  const liveEvents = b.events.filter((e) => new Date(e.startsAt) <= now && new Date(e.endsAt) >= now).map((e) => e.id);

  // Quests
  const questsCompleted: { questId: string; title: string }[] = [];
  const questsProgressed: { questId: string; title: string; ratio: number }[] = [];
  if (decision.xpEligible) {
    const ev: QuestEvent = { kind: "checkin", businessId: b.id, category: b.category.slug, city: bizCitySlug(b), isFirstVisit, isHiddenGem, collectedKin: collected, xp: visitXp, eventIds: liveEvents };
    for (const { snap: qs, def: qd } of questDefs) {
      const key = `${qs.id}:${periodKeyFor(qd.type as QuestTypeName, now, TZ)}`;
      const cur = x.quests[key] ?? { progress: {}, status: "IN_PROGRESS" as const };
      if (cur.status !== "IN_PROGRESS") continue;
      const r = applyQuestEvent(qd.requirements, cur.progress, ev);
      if (!r.changed) continue;
      x.quests[key] = { progress: r.state, status: r.completed ? "COMPLETED" : "IN_PROGRESS" };
      if (r.completed) {
        questsCompleted.push({ questId: qs.id, title: qs.title });
        notify(x, { type: "QUEST_COMPLETED", title: "Quest complete!", body: `${qs.title} — claim your reward.`, href: "/quests" });
      } else questsProgressed.push({ questId: qs.id, title: qs.title, ratio: questRatio(qd.requirements, r.state) });
    }
  }
  const rewardsUnlocked = unlockRewards(x, b.slug);
  const badgesEarned = evaluateBadges(x);
  for (const bg of badgesEarned) if (bg.xpReward) awards.push({ source: "BADGE", amount: bg.xpReward, reason: `Badge · ${bg.name}` });
  for (const a of awards) addXp(x, a.amount, a.reason, a.source);
  const levelAfter = levelForXp(x.totalXp, CFG.levels);
  if (levelAfter > levelBefore) notify(x, { type: "LEVEL_UP", title: `Level ${levelAfter}!`, body: "You leveled up as an explorer.", href: "/profile" });
  const lp = levelProgress(x.totalXp, CFG.levels);
  save();
  return {
    ok: true, checkInId: uid(), business: { id: b.id, name: b.name, slug: b.slug }, method: decision.method, xpEligible: decision.xpEligible, isFirstVisit,
    awards, xpTotalGained: sumXp(awards), user: { totalXp: x.totalXp, levelBefore, levelAfter, ratio: lp.ratio, ratioBefore, xpToNext: lp.xpToNext },
    kin: kinOut, streak, questsCompleted, questsProgressed, rewardsUnlocked, badgesEarned,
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
  const reward = rewardDefs.find((r) => r.dto.id === e.rewardId)!.dto;
  return { ...e, reward };
}

function rewardsView(x: Explorer) {
  const now = Date.now();
  for (const e of x.ents) if (e.status === "UNLOCKED" && e.expiresAt && new Date(e.expiresAt).getTime() < now) e.status = "EXPIRED";
  const visitedBiz = visitedIds(x);
  const locked = rewardDefs
    .filter(({ def, dto }) => {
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
  return x ?? fail(401, "UNAUTHORIZED", "Please sign in to continue your adventure.");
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

on("GET", "/api/meta", () => ok(snap.meta));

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
  const visited = [...visitedIds(x)].map(bizById).filter(Boolean) as BusinessDetailDTO[];
  return ok({
    cities: snap.passport.cities.map((c) => ({
      ...c,
      visited: visited.filter((b) => b.city === c.name).length,
      neighborhoods: c.neighborhoods.map((n) => ({ ...n, visited: visited.filter((b) => b.city === c.name && b.neighborhood === n.name).length })),
    })),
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
  return ok({ sections: snap.explore.sections.map((s) => ({ ...s, items: s.items.map((b) => summary(b, x, o)) })), weekend: snap.explore.weekend });
});
on("GET", "/api/businesses/nearby", (_m, q) => {
  const x = currentExplorer();
  const o = origin(q);
  if (!o) return fail(422, "INVALID", "A valid location is required.");
  const radius = Number(q.get("radius") ?? 5000);
  const cats = (q.get("categories") ?? "").split(",").filter(Boolean);
  const flag = (k: string) => q.get(k) === "true" || q.get(k) === "1";
  const items = snap.nearbyAll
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
  const results = snap.nearbyAll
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
    { kind: "query", label: "Cafés in Makati", query: "cafes in makati" },
    { kind: "query", label: "Things to do", query: "things to do" },
  ];
  if (p.length < 2) return ok({ suggestions: defaults });
  return ok({ suggestions: snap.nearbyAll.filter((b) => b.name.toLowerCase().includes(p)).slice(0, 6).map((b) => ({ kind: "place", label: b.name, href: `/place/${b.slug}` })) });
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
  const entries = snap.kins.entries
    .map((e) => ({ species: e.species, owned: x.kins[e.species.slug] ? kinProgress(x.kins[e.species.slug]!, x) : null }))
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
    rewards: rewardDefs.filter((r) => r.def.kin === k.slug).map((r) => r.dto),
  });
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
  if (st?.status === "CLAIMED") return fail(409, "ALREADY_CLAIMED", "You've already claimed this quest.");
  if (st?.status !== "COMPLETED") return fail(409, "NOT_COMPLETE", "Finish the quest first — you're getting close!");
  st.status = "CLAIMED";
  const levelBefore = levelForXp(x.totalXp, CFG.levels);
  const xp = q.def.reward.xp ?? 0;
  addXp(x, xp, `Quest · ${q.snap.title}`, "QUEST");
  let kinGranted: string | null = null;
  if (q.def.reward.kinKey && !x.kins[q.def.reward.kinKey]) {
    const s = speciesDTO(q.def.reward.kinKey);
    x.kins[s.slug] = { id: uid(), slug: s.slug, level: 1, xp: 0, stage: 1, cycle: 0, status: "ACTIVE", visits: 0, obtainedAt: nowIso() };
    kinGranted = s.name;
    notify(x, { type: "KIN_COLLECTED", title: `${s.name} joined you!`, body: `Quest reward from ${q.snap.title}.`, href: "/kins" });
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
  const qrSvg = await QRCode.toString(`libo://redeem/${red.id}`, { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } });
  return ok({ redemptionId: red.id, code, expiresAt: new Date(red.expiresAt).toISOString(), qrSvg, rewardTitle: dto.title, businessName: dto.business?.name ?? null }, 201);
});
on("GET", "/api/redemptions/:id", (m) => {
  const x = requireExplorer();
  if (isRes(x)) return x;
  const r = x.reds.find((rr) => rr.id === m[1]);
  if (!r) return fail(404, "NOT_FOUND", "That redemption couldn't be found.");
  return ok({ status: r.status === "PENDING" && r.expiresAt < Date.now() ? "EXPIRED" : r.status, verifiedAt: r.verifiedAt ?? null });
});

// Business (demo: Moonlight Café only)
const isBusiness = () => getWorld().session === "business" || getWorld().session === "admin";
const notStaff = () => fail(403, "FORBIDDEN", "You don't have access to that.");
on("GET", "/api/businesses", () => (isBusiness() ? ok(snap.myBusinesses) : ok({ businesses: [] })));
on("POST", "/api/businesses", () => fail(422, "INVALID", "Registering new businesses isn't available in the prototype."));
on("GET", "/api/businesses/:id/manage", () => (isBusiness() ? ok(getWorld().manage) : notStaff()));
on("GET", "/api/businesses/:id/analytics", (_m, q) => (isBusiness() ? ok(snap.analytics[q.get("days") ?? "30"] ?? snap.analytics["30"]) : notStaff()));
on("GET", "/api/businesses/:id/redemptions", () => (isBusiness() ? ok({ items: getWorld().bizRedemptions }) : notStaff()));
on("GET", "/api/businesses/:id/checkin-code", async (m) => {
  if (!isBusiness()) return notStaff();
  const b = bizById(m[1]!) ?? bizBySlug(MOONLIGHT_SLUG)!;
  const w = codeWindow();
  const code = checkinCode(b.id, w);
  const qrSvg = await QRCode.toString(`libo://checkin/${b.slug}?c=${code}`, { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } });
  return ok({ code, expiresAt: new Date((w + 1) * CFG.checkin.qrWindowSeconds * 1000).toISOString(), qrSvg, name: b.name });
});
on("POST", "/api/businesses/:id/redemptions/verify", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const code = String(body?.code ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  const moonlightId = bizBySlug(MOONLIGHT_SLUG)!.id;
  const w = getWorld();
  for (const x of Object.values(w.explorers)) {
    for (const red of [...x.reds].reverse()) {
      if (red.code !== code) continue;
      const ent = x.ents.find((e) => e.id === red.entId)!;
      const rd = rewardDefs.find((r) => r.dto.id === ent.rewardId)!;
      if (rd.dto.business?.id !== moonlightId) continue;
      if (red.status === "REDEEMED") return fail(409, "ALREADY_REDEEMED", "This reward was already redeemed.");
      if (red.status !== "PENDING") return fail(409, "CODE_INVALID", "This code is no longer valid. Ask the explorer to generate a new one.");
      if (red.expiresAt < Date.now()) return fail(409, "CODE_EXPIRED", "This code has expired. Ask the explorer to generate a new one.");
      red.status = "REDEEMED";
      red.verifiedAt = nowIso();
      ent.status = "REDEEMED";
      ent.redeemedAt = nowIso();
      let kinReset: { name: string; cycle: number } | null = null;
      if (rd.def.resetsKin && rd.def.kin && x.kins[rd.def.kin]) {
        const k = x.kins[rd.def.kin]!;
        const cycle = k.cycle + 1;
        (x.cycles[k.slug] ??= []).push({ cycle, completedAt: nowIso(), visits: k.visits });
        Object.assign(k, { level: 1, xp: 0, stage: 1, cycle, visits: 0, status: "ACTIVE" });
        kinReset = { name: speciesDTO(k.slug).name, cycle };
      }
      notify(x, { type: "REWARD_REDEEMED", title: "Reward redeemed — enjoy!", body: kinReset ? `${rd.dto.title}. ${kinReset.name} is starting journey #${kinReset.cycle + 1}.` : rd.dto.title, href: "/rewards" });
      evaluateBadges(x);
      w.bizRedemptions.unshift({ id: red.id, reward: rd.dto.title, explorer: x.profile.displayName, at: nowIso() });
      save();
      return ok({ redemptionId: red.id, rewardTitle: rd.dto.title, explorer: x.profile.displayName, kinReset });
    }
  }
  return fail(404, "CODE_NOT_FOUND", "We couldn't find that code. Ask the explorer to refresh their reward screen.");
});
on("PATCH", "/api/businesses/:id", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const w = getWorld();
  const { hours, publish: _p, ...fields } = (body ?? {}) as Record<string, unknown>;
  Object.assign(w.manage, fields, hours ? { hours } : {});
  save();
  return ok({ ok: true });
});
on("POST", "/api/businesses/:id/rewards", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const b = body as { title: string; description: string; terms: string; requirement: { type: string; level?: number; count?: number }; inventory: number | null };
  getWorld().manage.rewards.unshift({ id: uid(), title: b.title, description: b.description, terms: b.terms, requirement: b.requirement, inventory: b.inventory, redeemedCount: 0, isActive: true, resetsKin: b.requirement.type === "kin_level" && (b.requirement.level ?? 0) >= 10, expiresAt: null });
  save();
  return ok({ ok: true }, 201);
});
on("PATCH", "/api/businesses/:id/rewards/:rid", (m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const r = (getWorld().manage.rewards as { id: string; isActive: boolean }[]).find((rr) => rr.id === m[2]);
  if (r) r.isActive = Boolean(body?.isActive);
  save();
  return ok({ ok: true });
});
on("POST", "/api/businesses/:id/quests", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const b = body as { title: string; description: string; visits: number; rewardXp: number; endsAt: string | null };
  getWorld().manage.quests.unshift({ id: uid(), title: b.title, description: b.description, requirements: [{ count: b.visits }], reward: { xp: b.rewardXp }, endsAt: b.endsAt, isActive: true });
  save();
  return ok({ ok: true }, 201);
});
on("POST", "/api/businesses/:id/events", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const b = body as { name: string; startsAt: string; endsAt: string; capacity: number | null };
  getWorld().manage.events.unshift({ id: uid(), name: b.name, startsAt: b.startsAt, endsAt: b.endsAt, capacity: b.capacity, _count: { participations: 0 } });
  save();
  return ok({ ok: true }, 201);
});
on("PUT", "/api/businesses/:id/kin", (_m, _q, body) => {
  if (!isBusiness()) return notStaff();
  const k = getWorld().manage.kinSpecies[0];
  if (k) Object.assign(k, { name: body?.name, personality: body?.personality, lore: body?.lore });
  save();
  return ok({ ok: true });
});
on("POST", "/api/businesses/:id/media", async (_m, _q, _b, form) => {
  if (!isBusiness()) return notStaff();
  const file = form?.get("file");
  if (!(file instanceof File)) return fail(422, "INVALID", "Choose an image to upload.");
  const url = await shrinkImage(file, 900);
  getWorld().manage.media.push({ id: uid(), kind: String(form?.get("kind") ?? "GALLERY"), url, thumbnailUrl: url, alt: String(form?.get("alt") ?? "photo") });
  save();
  return ok({ ok: true }, 201);
});
on("DELETE", "/api/businesses/:id/media", (_m, q) => {
  if (!isBusiness()) return notStaff();
  const w = getWorld();
  w.manage.media = (w.manage.media as { id: string }[]).filter((x) => x.id !== q.get("mediaId"));
  save();
  return ok({ ok: true });
});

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
        return fail(500, "INTERNAL", "Oops — LIBO hit a bump in the road.");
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
