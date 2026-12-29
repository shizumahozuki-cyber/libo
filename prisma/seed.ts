/**
 * LIBO development seed. Deterministic demo content, clearly marked isDemo.
 *
 * Static content (places, Kins, quests, rewards) is inserted directly. Explorer
 * history is then *replayed through the real check-in service* with past
 * timestamps, so every XP ledger row, Kin level, quest and reward in the demo is
 * produced by production code paths — nothing is hand-faked.
 *
 * Run: npm run db:seed   (uses --conditions=react-server so server modules load outside Next)
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import { PrismaClient, type Prisma } from "@prisma/client";
import { BADGES, BUSINESSES, CATEGORIES, CITIES, EVENTS, EXPLORERS, JADES_FRIENDS, JADES_REQUEST, KINS, MOONLIGHT_CROWD, MOONLIGHT_PAIRS, QUESTS, REVIEWS, REWARDS, SEASONS } from "./seed-data/content";
import { logoSvg, sceneSvg, type SceneKind } from "./seed-data/scenes";
import { performCheckin } from "../src/server/services/checkin.service";
import { claimQuest } from "../src/server/services/quest.service";
import { startRedemption, verifyRedemption } from "../src/server/services/reward.service";
import { resetRateLimits } from "../src/server/rate-limit";
import type { SessionUser } from "../src/server/auth/session";

const db = new PrismaClient();
const DEMO_PASSWORD = "explore2026";
const STORAGE = path.resolve(process.env.STORAGE_LOCAL_DIR ?? "./storage");
const NOW = new Date();
const MANILA_OFFSET_H = 8;

/** A Manila-local wall-clock time `daysAgo` days before today. */
function at(daysAgo: number, hour: number, minute = 0): Date {
  const local = new Date(NOW.getTime() + MANILA_OFFSET_H * 3_600_000);
  const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysAgo, hour - MANILA_OFFSET_H, minute));
  return d;
}

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = prng(20261128);

async function writeImage(key: string, svg: string, thumb = true) {
  const dir = path.join(STORAGE, "demo");
  await mkdir(dir, { recursive: true });
  const img = sharp(Buffer.from(svg));
  const full = await img.clone().webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  await writeFile(path.join(dir, `${key}.webp`), full.data);
  if (thumb) await writeFile(path.join(dir, `${key}_t.webp`), await img.clone().resize({ width: 480 }).webp({ quality: 72 }).toBuffer());
  return { url: `/api/media/demo/${key}.webp`, thumbnailUrl: thumb ? `/api/media/demo/${key}_t.webp` : null, width: full.info.width, height: full.info.height };
}

/**
 * Remove all demo content AND any user's interactions with it (dev databases accumulate
 * real test accounts that visited demo places). Non-demo users' cached XP is then
 * recomputed from their remaining ledger so projections never drift.
 */
async function clearDemo() {
  // Includes places someone set up while signed in as a demo owner.
  const demoPlaces: Prisma.BusinessWhereInput = { OR: [{ isDemo: true }, { owner: { isDemo: true } }] };
  const ids = (await db.business.findMany({ where: demoPlaces, select: { id: true } })).map((b) => b.id);
  const speciesIds = (await db.kinSpecies.findMany({ where: { OR: [{ slug: { in: KINS.map((k) => k.key) } }, { businessId: { in: ids } }] }, select: { id: true } })).map((k) => k.id);
  const demoUserIds = (await db.user.findMany({ where: { isDemo: true }, select: { id: true } })).map((u) => u.id);
  const touched = { OR: [{ businessId: { in: ids } }, { userId: { in: demoUserIds } }] };

  await db.analyticsEvent.deleteMany({ where: touched });
  await db.user.updateMany({ where: { OR: [{ isDemo: true }, { activeKin: { speciesId: { in: speciesIds } } }] }, data: { activeKinId: null } });
  await db.rewardRedemption.deleteMany({ where: { OR: [{ businessId: { in: ids } }, { userId: { in: demoUserIds } }] } });
  await db.kinCycleRecord.deleteMany({ where: { OR: [{ userId: { in: demoUserIds } }, { userKin: { speciesId: { in: speciesIds } } }] } });
  await db.xPTransaction.deleteMany({ where: { OR: [...touched.OR, { checkIn: { businessId: { in: ids } } }] } });
  await db.checkIn.deleteMany({ where: touched });
  await db.userKin.deleteMany({ where: { OR: [{ userId: { in: demoUserIds } }, { speciesId: { in: speciesIds } }] } });
  await db.questProgress.deleteMany({ where: { OR: [{ userId: { in: demoUserIds } }, { quest: { slug: { in: QUESTS.map((q) => q.slug) } } }] } });
  await db.event.deleteMany({ where: { businessId: { in: ids } } });
  await db.quest.deleteMany({ where: { slug: { in: QUESTS.map((q) => q.slug) } } });
  await db.season.deleteMany({ where: { slug: { in: SEASONS.map((s) => s.slug) } } });
  await db.reward.deleteMany({ where: { businessId: { in: ids } } });
  await db.kinSpecies.deleteMany({ where: { id: { in: speciesIds } } });
  await db.business.deleteMany({ where: demoPlaces });
  await db.auditLog.deleteMany({ where: { actorId: { in: demoUserIds } } });
  await db.user.deleteMany({ where: { isDemo: true } });
  await db.devMail.deleteMany({});

  const { levelForXp, DEFAULT_GAME_CONFIG } = await import("../src/lib/game");
  const sums = await db.xPTransaction.groupBy({ by: ["userId"], _sum: { amount: true } });
  const byUser = new Map(sums.map((r) => [r.userId, r._sum.amount ?? 0]));
  for (const u of await db.user.findMany({ select: { id: true, totalXp: true } })) {
    const total = byUser.get(u.id) ?? 0;
    if (total !== u.totalXp) await db.user.update({ where: { id: u.id }, data: { totalXp: total, level: levelForXp(total, DEFAULT_GAME_CONFIG.levels) } });
  }
}

async function main() {
  console.log("🌱 Seeding LIBO demo data…");
  await clearDemo();
  await rm(path.join(STORAGE, "demo"), { recursive: true, force: true }); // drawn again below; drops pictures of places no longer in the demo

  // ── Reference data ──
  for (const [i, c] of CATEGORIES.entries()) await db.category.upsert({ where: { slug: c.slug }, create: { ...c, sortOrder: i }, update: { ...c, sortOrder: i } });
  const categories = new Map((await db.category.findMany()).map((c) => [c.slug, c]));
  for (const c of CITIES) {
    const { neighborhoods, ...city } = c;
    const row = await db.city.upsert({ where: { slug: c.slug }, create: city, update: city });
    for (const n of neighborhoods) await db.neighborhood.upsert({ where: { cityId_slug: { cityId: row.id, slug: n.slug } }, create: { ...n, cityId: row.id }, update: n });
  }
  // Towns from an older demo with no places left would still show up in onboarding.
  const leftover = { slug: { notIn: CITIES.map((c) => c.slug) }, businesses: { none: {} } };
  await db.profile.updateMany({ where: { city: leftover }, data: { cityId: null } });
  await db.city.deleteMany({ where: leftover });
  const cities = new Map((await db.city.findMany({ include: { neighborhoods: true } })).map((c) => [c.slug, c]));
  for (const b of BADGES) await db.badge.upsert({ where: { slug: b.slug }, create: b, update: b });

  // ── Accounts ──
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const mkUser = (email: string, role: Prisma.UserCreateInput["role"], username: string, displayName: string, extra: Partial<Prisma.ProfileUncheckedCreateWithoutUserInput> = {}) =>
    db.user.create({
      data: {
        email, role, passwordHash: hash, emailVerified: NOW, isDemo: true,
        profile: { create: { username, displayName, onboardedAt: NOW, locationEnabled: true, interests: [], ...extra } },
        collections: { create: { name: "Saved places", isDefault: true } },
      },
    });
  const admin = await mkUser("admin@demo.libo.app", "SUPER_ADMIN", "libo_admin", "LIBO Admin");
  const moonlightOwner = await mkUser("owner@moonlight.demo.libo.app", "BUSINESS_OWNER", "rosa_moonlight", "Rosa Dizon");
  const partner = await mkUser("partners@demo.libo.app", "BUSINESS_OWNER", "libo_partners", "LIBO Partner Owner");
  const pendingOwner = await mkUser("owner@bayanihan.demo.libo.app", "BUSINESS_OWNER", "bayanihan_bakery", "Carlo Reyes");
  const explorers = new Map<string, { id: string }>();
  for (const e of EXPLORERS) {
    const u = await mkUser(e.email, "USER", e.username, e.displayName, { interests: e.interests, bio: e.bio, cityId: cities.get(e.city)!.id });
    explorers.set(e.email, u);
  }

  // ── Businesses + media ──
  const biz = new Map<string, { id: string; lat: number; lng: number; publishedAt: Date }>();
  for (const [i, b] of BUSINESSES.entries()) {
    const city = cities.get(b.city)!;
    const hood = city.neighborhoods.find((n) => n.slug === b.neighborhood);
    const owner = b.owner === "moonlight" ? moonlightOwner : partner;
    const publishedAt = new Date(NOW.getTime() - b.publishedDaysAgo * 86_400_000);
    const media: Prisma.BusinessMediaCreateWithoutBusinessInput[] = [];
    const shots: [SceneKind, "COVER" | "INTERIOR" | "EXTERIOR" | "MENU", string][] = [
      ["cover", "COVER", `Inside ${b.name}`],
      ["interior", "INTERIOR", `${b.name} interior`],
      ["exterior", "EXTERIOR", `${b.name} storefront at dusk`],
      ["menu", "MENU", `Favourites at ${b.name}`],
    ];
    for (const [j, [kind, mk, alt]] of shots.entries()) {
      const img = await writeImage(`${b.slug}-${kind}`, sceneSvg(kind, b.palette, b.prop, 1000 + i * 17 + j));
      media.push({ kind: mk, alt, sortOrder: j, ...img });
    }
    const logo = await writeImage(`${b.slug}-logo`, logoSvg(b.palette, 77 + i), false);
    media.push({ kind: "LOGO", alt: `${b.name} logo`, sortOrder: 0, ...logo });

    const row = await db.business.create({
      data: {
        slug: b.slug, name: b.name, legalName: `${b.name} Inc. (demo)`, tagline: b.tagline, description: b.description, status: "VERIFIED",
        ownerId: owner.id, categoryId: categories.get(b.category)!.id, cityId: city.id, neighborhoodId: hood?.id,
        phone: b.phone, website: b.website ?? null, socialLinks: b.instagram ? { instagram: b.instagram } : {},
        tags: b.tags, cuisine: b.cuisine ?? [], priceLevel: b.priceLevel, avgSpendCents: b.owner === "moonlight" ? 15_000 : null, checkinSecret: randomBytes(24).toString("base64url"),
        isDemo: true, verifiedAt: publishedAt, publishedAt, createdAt: publishedAt,
        locations: { create: { address: b.address, lat: b.lat, lng: b.lng, isPrimary: true, radiusM: b.prop === "stalls" || b.prop === "arches" ? 150 : 80 } },
        staff: { create: { userId: owner.id, role: "OWNER" } },
        hours: { create: b.hours },
        media: { create: media },
        menuItems: { create: (b.menu ?? []).map((m, k) => ({ name: m.name, description: m.description, priceCents: m.price, section: m.section ?? "Menu", isSignature: m.signature ?? false, sortOrder: k })) },
      },
    });
    biz.set(b.slug, { id: row.id, lat: b.lat, lng: b.lng, publishedAt });
  }

  // A pending application for the admin verification queue.
  await db.business.create({
    data: {
      slug: "bayanihan-bakery", name: "Bayanihan Bakery", legalName: "Bayanihan Bakeshop OPC (demo)", tagline: "Pandesal at 5 AM, every day", status: "PENDING",
      description: "Neighbourhood bakery in Labo baking pandesal, ensaymada and Spanish bread since 2009. Applying to join LIBO.",
      ownerId: pendingOwner.id, categoryId: categories.get("food")!.id, cityId: cities.get("labo")!.id, phone: "+63 917 555 0199", email: "owner@bayanihan.demo.libo.app",
      checkinSecret: randomBytes(24).toString("base64url"), isDemo: true, socialLinks: { ownerName: "Carlo Reyes" },
      locations: { create: { address: "Labo town proper, Labo, Camarines Norte", lat: 14.15545, lng: 122.83068 } },
      staff: { create: { userId: pendingOwner.id, role: "OWNER" } },
    },
  });

  // ── Kins ──
  const species = new Map<string, string>();
  for (const k of KINS) {
    const s = await db.kinSpecies.create({
      data: {
        slug: k.key, name: k.name, title: k.title, rarity: k.rarity, categoryId: categories.get(k.category)?.id, businessId: k.business ? biz.get(k.business)!.id : null,
        personality: k.personality, lore: k.lore, ability: k.ability, maxLevel: k.maxLevel, templateKey: k.templateKey, favouriteSnack: k.snack,
        availableFrom: k.availableFrom ? new Date(k.availableFrom) : null, availableTo: k.availableTo ? new Date(k.availableTo) : null,
        palette: k.key === "parol-maya" ? { variant: "parol" } : {},
        evolutions: { create: k.stages.map((st, i) => ({ stage: i + 1, name: st.name, minLevel: st.minLevel, description: st.description, artworkKey: `${k.key === "parol-maya" ? "parol" : k.art}-${i + 1}` })) },
      },
    });
    species.set(k.key, s.id);
  }

  // ── Rewards, quests, events ──
  const rewards = new Map<string, string>();
  for (const r of REWARDS) {
    const row = await db.reward.create({
      data: { businessId: biz.get(r.business)!.id, kinSpeciesId: r.kin ? species.get(r.kin) : null, resetsKin: r.resetsKin ?? false, title: r.title, description: r.description, terms: r.terms, requirement: r.requirement, inventory: r.inventory, validityDays: r.validityDays, costCents: r.costCents, createdAt: new Date(NOW.getTime() - 60 * 86_400_000) },
    });
    rewards.set(r.key, row.id);
  }
  const seasons = new Map<string, { id: string; startsAt: Date; endsAt: Date }>();
  for (const { kin, ...x } of SEASONS) seasons.set(x.slug, await db.season.create({ data: { ...x, startsAt: new Date(x.startsAt), endsAt: new Date(x.endsAt), kinSpeciesId: species.get(kin) } }));
  const quests = new Map<string, string>();
  for (const q of QUESTS) {
    const requirements = q.requirements.map((r) => (r.type === "visit_business" ? { ...r, businessId: biz.get(r.businessId)!.id } : r));
    const { rewardKey, kinKey, ...reward } = q.reward;
    const season = q.season ? seasons.get(q.season) : undefined;
    const row = await db.quest.create({
      data: {
        slug: q.slug, title: q.title, description: q.description, type: q.type, requirements, sortOrder: q.sortOrder,
        reward: { ...reward, ...(rewardKey ? { rewardId: rewards.get(rewardKey) } : {}), ...(kinKey ? { kinSpeciesId: species.get(kinKey) } : {}) },
        businessId: q.business ? biz.get(q.business)!.id : null, cityId: q.city ? cities.get(q.city)!.id : null,
        seasonId: season?.id,
        startsAt: season?.startsAt ?? (q.startsInDays ? at(-q.startsInDays, 0) : new Date(NOW.getTime() - 90 * 86_400_000)),
        endsAt: season?.endsAt ?? (q.endsInDays ? at(-q.endsInDays, 23, 59) : null),
      },
    });
    quests.set(q.slug, row.id);
  }
  for (const e of EVENTS) {
    const b = biz.get(e.business)!;
    const localDay = new Date(NOW.getTime() + MANILA_OFFSET_H * 3_600_000).getUTCDay();
    const wait = e.weekday === undefined ? 0 : (e.weekday - ((localDay + e.inDays) % 7) + 7) % 7;
    const startsAt = at(-(e.inDays + wait), e.hour);
    const address = BUSINESSES.find((x) => x.slug === e.business)!.address;
    const ev = await db.event.create({
      data: { businessId: b.id, name: e.name, description: e.description, startsAt, endsAt: new Date(startsAt.getTime() + e.hours * 3_600_000), address, lat: b.lat, lng: b.lng, capacity: e.capacity, questId: e.questSlug ? quests.get(e.questSlug) : null, kinSpeciesId: e.questSlug === "parol-night" ? species.get("parol-maya") : null },
    });
    for (const [email] of [...explorers].slice(0, 2 + Math.floor(rand() * 5))) await db.eventParticipation.create({ data: { eventId: ev.id, userId: explorers.get(email)!.id } });
  }

  // ── Friends ──
  const befriend = (a: string, b: string, daysAgo: number, accepted = true) =>
    db.friendship.create({ data: { userAId: a < b ? a : b, userBId: a < b ? b : a, requestedById: a, createdAt: at(daysAgo, 18), acceptedAt: accepted ? at(daysAgo, 19) : null } });
  for (const [i, email] of JADES_FRIENDS.entries()) await befriend(explorers.get(email)!.id, explorers.get("jade@demo.libo.app")!.id, 40 - i * 9);
  await befriend(explorers.get(JADES_REQUEST)!.id, explorers.get("jade@demo.libo.app")!.id, 1, false);

  // ── Replay explorer journeys through the real check-in service ──
  type Visit = { slug: string; when: Date };
  const visit = async (userId: string, v: Visit) => {
    resetRateLimits();
    const b = biz.get(v.slug)!;
    const jitter = () => (rand() - 0.5) * 0.0003; // ~±15 m
    const res = await performCheckin(userId, { businessId: b.id, position: { lat: b.lat + jitter(), lng: b.lng + jitter(), accuracyM: 8 + Math.round(rand() * 12) } }, v.when);
    if (!res.ok) console.warn(`   ⚠ ${v.slug} @ ${v.when.toISOString()}: ${res.code}`);
    return res;
  };

  // Jade: one visit away from maxing Bigbrew, on a long streak.
  const jade = explorers.get("jade@demo.libo.app")!;
  const jadePlan: Visit[] = [
    ...[27, 24, 21, 18, 15, 12, 9, 6, 3, 1].map((d) => ({ slug: "moonlight-cafe", when: at(d, 20, 10) })),
    { slug: "pinyahan-halo-halo", when: at(21, 15) },
    { slug: "bantayog-heritage-walks", when: at(18, 9) },
    { slug: "pantalan-grill", when: at(15, 12) },
    { slug: "mercedes-saturday-market", when: at(14, 9) },
    { slug: "kanto-kape", when: at(11, 8) },
    { slug: "night-owl-bagasbas", when: at(10, 22) },
    { slug: "greenhaus-plant-cafe", when: at(8, 10) },
    { slug: "mercedes-saturday-market", when: at(7, 9, 30) },
    { slug: "kanto-kape", when: at(6, 8) },
    { slug: "lola-nenas-kitchen", when: at(4, 12, 30) },
  ];
  for (const v of jadePlan.sort((a, b) => a.when.getTime() - b.when.getTime())) await visit(jade.id, v);

  // Kat: completed one full Bigbrew journey (max → reward → redeemed → reset), now on journey #2.
  const kat = explorers.get("kat@demo.libo.app")!;
  const katPlan: Visit[] = [
    ...Array.from({ length: 11 }, (_, i) => ({ slug: "moonlight-cafe", when: at(52 - i * 3, 19) })),
    { slug: "bantayog-heritage-walks", when: at(40, 8) },
    { slug: "pantalan-grill", when: at(33, 13) },
    { slug: "pinyahan-halo-halo", when: at(25, 16) },
  ];
  for (const v of katPlan.sort((a, b) => a.when.getTime() - b.when.getTime())) await visit(kat.id, v);
  const ownerSession: SessionUser = { id: moonlightOwner.id, email: moonlightOwner.email, role: "BUSINESS_OWNER", emailVerified: NOW, isDemo: true, onboarded: true, displayName: "Rosa Dizon", username: "rosa_moonlight" };
  const katReward = await db.userReward.findFirst({ where: { userId: kat.id, rewardId: rewards.get("moonlight-signature"), status: "UNLOCKED" } });
  if (katReward) {
    const redeemAt = at(19, 19, 30);
    const red = await startRedemption(kat.id, katReward.id, redeemAt);
    await verifyRedemption(ownerSession, biz.get("moonlight-cafe")!.id, { code: red.code }, new Date(redeemAt.getTime() + 60_000));
  } else console.warn("   ⚠ Kat did not unlock the Moonlight Signature");
  for (const d of [16, 12, 8, 5, 2]) await visit(kat.id, { slug: "moonlight-cafe", when: at(d, 19) });
  try {
    await claimQuest(kat.id, quests.get("moonlight-regular")!, at(40, 20));
  } catch {
    /* already claimed or not complete */
  }

  // Everyone else: deterministic, plausible histories near home.
  const near: Record<string, string[]> = {
    daet: ["moonlight-cafe", "sikat-roastery", "pinyahan-halo-halo", "lakbay-bookshop", "arcade-tambayan", "bantayog-heritage-walks", "alon-surf-club", "night-owl-bagasbas", "greenhaus-plant-cafe"],
    mercedes: ["mercedes-saturday-market", "pantalan-grill", "alon-surf-club", "moonlight-cafe"],
    vinzons: ["lola-nenas-kitchen", "layag-calaguas-tours", "moonlight-cafe", "pinyahan-halo-halo"],
    labo: ["kanto-kape", "ugat-ceramics", "arcade-tambayan", "moonlight-cafe"],
    paracale: ["habi-coffee", "ginintuan-goldsmiths", "kanto-kape"],
  };
  for (const e of EXPLORERS.filter((x) => !["jade@demo.libo.app", "kat@demo.libo.app"].includes(x.email))) {
    const u = explorers.get(e.email)!;
    const pool = near[e.city]!;
    const plan: Visit[] = [];
    const n = 4 + Math.floor(rand() * 9);
    for (let i = 0; i < n; i++) {
      const slug = pool[Math.floor(rand() * pool.length)]!;
      const daysAgo = 1 + Math.floor(rand() * 29);
      const when = at(daysAgo, 9 + Math.floor(rand() * 11), Math.floor(rand() * 60));
      if (when < biz.get(slug)!.publishedAt) continue;
      if (plan.some((p) => p.slug === slug && Math.abs(p.when.getTime() - when.getTime()) < 86_400_000)) continue;
      if (plan.some((p) => Math.abs(p.when.getTime() - when.getTime()) < 2 * 3_600_000)) continue;
      plan.push({ slug, when });
    }
    for (const v of plan.sort((a, b) => a.when.getTime() - b.when.getTime())) await visit(u.id, v);
  }

  // Moonlight's crowd: eight weeks of visits, a few refused attempts, and rewards used along the way.
  const moonlight = biz.get("moonlight-cafe")!;
  const today = new Date(NOW.getTime() + MANILA_OFFSET_H * 3_600_000);
  const sinceMonday = (today.getUTCDay() + 6) % 7;
  const crowd = new Map<string, string>();
  for (const [i, c] of MOONLIGHT_CROWD.entries()) {
    const partnerIndex = MOONLIGHT_CROWD.findIndex((x) => x.name === MOONLIGHT_PAIRS[c.name]);
    const u = await mkUser(`${c.name.toLowerCase()}@crowd.demo.libo.app`, "USER", `${c.name.toLowerCase()}_${10 + i}`, c.name, { interests: ["coffee"], cityId: cities.get("daet")!.id });
    crowd.set(c.name, u.id);
    if (partnerIndex >= 0) await befriend(u.id, crowd.get(MOONLIGHT_PAIRS[c.name]!)!, 60);
    let n = 0;
    for (let week = c.since; week >= (c.last ?? 0); week--) {
      for (const day of [...c.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) {
        const daysAgo = sinceMonday + week * 7 - ((day + 6) % 7);
        // Someone with a friend here comes when the friend does, a few minutes later.
        const like = partnerIndex >= 0 && MOONLIGHT_CROWD[partnerIndex]!.days.includes(day) ? partnerIndex : i;
        const when = new Date(at(daysAgo, 8 + ((like * 5 + day * 3 + week) % 13), (like * 17 + week * 11) % 60).getTime() + (like === i ? 0 : 6 * 60_000));
        if (when.getTime() > NOW.getTime() - 20 * 60_000) continue; // not in the future
        if (c.skip && ++n % c.skip === 0) continue;
        await visit(u.id, { slug: "moonlight-cafe", when });
        // Regulars use what they earn on their next visit; about half remember the small one.
        const earned = await db.userReward.findMany({ where: { userId: u.id, status: "UNLOCKED", unlockedAt: { lt: when } }, include: { reward: true } });
        for (const e of earned) {
          if (!e.reward.resetsKin && i % 2) continue;
          const red = await startRedemption(u.id, e.id, new Date(when.getTime() + 5 * 60_000));
          await verifyRedemption(ownerSession, moonlight.id, { code: red.code }, new Date(when.getTime() + 6 * 60_000));
        }
      }
    }
    // Some people try from home. LIBO says no, and the owner hears about it in the weekly report.
    if (i % 4 === 1) {
      const when = at(sinceMonday + (i % 3) * 7 - 2 + 7, 21, i);
      resetRateLimits();
      await performCheckin(u.id, { businessId: moonlight.id, position: { lat: moonlight.lat + 0.012, lng: moonlight.lng - 0.02, accuracyM: 14 } }, when);
    }
  }

  // ── Reviews ──
  for (const r of REVIEWS) await db.review.create({ data: { businessId: biz.get(r.business)!.id, userId: explorers.get(r.by)!.id, rating: r.rating, body: r.body, createdAt: new Date(NOW.getTime() - Math.floor(rand() * 40) * 86_400_000) } });

  // ── Demo analytics: map impressions and profile views over 30 days (flagged demo:true) ──
  const analytics: Prisma.AnalyticsEventCreateManyInput[] = [];
  for (const [slug, b] of biz) {
    const base = slug === "moonlight-cafe" ? 26 : 6 + Math.floor(rand() * 10);
    for (let d = 0; d < 30; d++) {
      const day = at(d, 12);
      if (day < b.publishedAt) continue;
      const imps = Math.round(base * (2.5 + rand() * 2) * (1 + (29 - d) / 60));
      const views = Math.round(imps * (0.18 + rand() * 0.1));
      for (let k = 0; k < imps; k++) analytics.push({ name: "map_impression", businessId: b.id, properties: { demo: true }, createdAt: new Date(day.getTime() + k * 60_000) });
      for (let k = 0; k < views; k++) analytics.push({ name: "business_viewed", businessId: b.id, properties: { demo: true }, createdAt: new Date(day.getTime() + k * 90_000) });
    }
  }
  await db.analyticsEvent.createMany({ data: analytics });

  // A sample moderation report.
  await db.report.create({ data: { reporterId: explorers.get("luis@demo.libo.app")!.id, targetType: "BUSINESS", targetId: biz.get("ginintuan-goldsmiths")!.id, reason: "INCORRECT_INFORMATION", details: "Opening hours on Saturday look wrong. They close at noon, not 6." } });

  // Jade's Bigbrew is two snacks away from its best dance move.
  const jadesBigbrew = await db.userKin.findFirstOrThrow({ where: { userId: jade.id, speciesId: species.get("bigbrew") } });
  await db.userKin.update({ where: { id: jadesBigbrew.id }, data: { hearts: 3, heartsAt: NOW, fed: 5 } });
  await db.userKin.updateMany({ where: { userId: jade.id, id: { not: jadesBigbrew.id } }, data: { hearts: 2, heartsAt: NOW, fed: 1 } });
  await db.user.update({ where: { id: jade.id }, data: { activeKinId: jadesBigbrew.id } });

  // Trim replayed notifications to a realistic recent inbox.
  for (const [, u] of explorers) {
    const keep = await db.notification.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true } });
    await db.notification.deleteMany({ where: { userId: u.id, id: { notIn: keep.map((k) => k.id) } } });
    // Replaying wrote them all just now; spread them over the last days like a real inbox.
    for (const [i, k] of keep.entries()) await db.notification.update({ where: { id: k.id }, data: { createdAt: new Date(NOW.getTime() - [0.4, 3, 22, 49, 71, 120][i]! * 3_600_000) } });
  }

  await new Promise((r) => setTimeout(r, 1500)); // let fire-and-forget analytics flush
  const jadeRow = await db.user.findUniqueOrThrow({ where: { id: jade.id }, include: { kins: { include: { species: true } }, streak: true } });
  const bigbrew = jadeRow.kins.find((k) => k.species.slug === "bigbrew");
  console.log(`✅ Seed complete.
   Jade: level ${jadeRow.level}, ${jadeRow.totalXp} XP, ${jadeRow.kins.length} Kins, streak ${jadeRow.streak?.current ?? 0}
   Bigbrew: level ${bigbrew?.level} (${bigbrew?.xp} kin XP) — one more Moonlight check-in maxes it
   Demo password for all demo accounts: ${DEMO_PASSWORD}
     explorer  jade@demo.libo.app
     business  owner@moonlight.demo.libo.app
     admin     admin@demo.libo.app`);
  void admin;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
