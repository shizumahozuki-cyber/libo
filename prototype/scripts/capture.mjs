// Captures demo API responses from a running LIBO dev server (seeded) into src/data/snapshot.json,
// and copies the demo pictures the seed drew. Run after `npm run db:seed`:  node prototype/scripts/capture.mjs
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
const BASE = process.env.BASE ?? "http://localhost:3000";
const ORIGIN = "lat=14.11442&lng=122.95508";

async function session(account) {
  const r = await fetch(`${BASE}/api/auth/demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ account }) });
  const cookie = r.headers.get("set-cookie").split(";")[0];
  return async (path) => {
    const res = await fetch(BASE + path, { headers: { cookie } });
    if (!res.ok) throw new Error(`${path} → ${res.status}`);
    return res.json();
  };
}

const snap = { capturedAt: new Date().toISOString() };
const jade = await session("explorer");
snap.meta = await jade("/api/meta");
snap.me = await jade("/api/me");
snap.explore = await jade(`/api/explore?${ORIGIN}`);
snap.nearbyAll = (await jade(`/api/businesses/nearby?${ORIGIN}&radius=50000`)).items;
snap.businesses = {};
for (const b of snap.nearbyAll) snap.businesses[b.slug] = await jade(`/api/businesses/${b.slug}?${ORIGIN}`);
snap.kins = await jade("/api/kins");
snap.kinDetails = {};
for (const e of snap.kins.entries.filter((x) => x.owned)) snap.kinDetails[e.species.slug] = await jade(`/api/kins/${e.owned.id}`);
snap.quests = await jade("/api/quests");
snap.rewards = await jade("/api/rewards");
snap.passport = await jade("/api/passport");
snap.badges = await jade("/api/badges");
snap.activity = await jade("/api/activity");
snap.notifications = await jade("/api/notifications");
snap.friends = await jade("/api/friends");
snap.leaderboards = {};
for (const period of ["weekly", "monthly", "all"]) for (const scope of ["global", "city", "friends"]) for (const metric of ["xp", "discoveries"])
  snap.leaderboards[`${period}:${scope}:${metric}`] = await jade(`/api/leaderboards?period=${period}&scope=${scope}&metric=${metric}`);

const biz = await session("business");
snap.myBusinesses = await biz("/api/businesses");
const bid = snap.myBusinesses.businesses[0].id;
snap.manage = await biz(`/api/businesses/${bid}/manage`);
snap.analytics = {};
for (const d of [7, 30, 90]) snap.analytics[d] = await biz(`/api/businesses/${bid}/analytics?days=${d}`);
snap.bizRedemptions = await biz(`/api/businesses/${bid}/redemptions`);

// Moonlight's comings and goings, so the phone can work out any week's report itself. People become numbers.
const env = fileURLToPath(new URL("../../.env", import.meta.url));
if (!process.env.DATABASE_URL && existsSync(env)) process.loadEnvFile(env);
const db = new PrismaClient();
const since = new Date(Date.now() - 70 * 86_400_000);
const here = { businessId: bid };
const ids = new Map();
const person = (id) => (ids.has(id) || ids.set(id, ids.size), ids.get(id));
const local = (d) => new Date(d.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);
const checkins = await db.checkIn.findMany({ where: { ...here, createdAt: { gte: since } }, orderBy: { createdAt: "asc" }, select: { userId: true, status: true, rejectReason: true, flags: true, createdAt: true } });
const verified = checkins.filter((c) => c.status === "VERIFIED");
// w = came with a friend
const visits = verified.map((c) => ({ u: person(c.userId), at: c.createdAt.toISOString(), ...(c.flags.includes("together") ? { w: 1 } : {}) }));
const firsts = await db.checkIn.groupBy({ by: ["userId"], where: { ...here, status: "VERIFIED", userId: { in: [...ids.keys()] } }, _min: { createdAt: true } });
const jadeId = (await db.user.findUniqueOrThrow({ where: { email: "jade@demo.libo.app" } })).id;
// Which places already count for a quest, not just how many.
snap.questProgress = Object.fromEntries((await db.questProgress.findMany({ where: { userId: jadeId } })).map((p) => [`${p.questId}:${p.periodKey}`, p.progress]));
const seen = {};
for (const e of await db.analyticsEvent.findMany({ where: { ...here, name: { in: ["map_impression", "business_viewed"] }, createdAt: { gte: since } }, select: { name: true, createdAt: true } })) {
  const d = (seen[local(e.createdAt)] ??= { map: 0, opened: 0 });
  d[e.name === "map_impression" ? "map" : "opened"]++;
}
snap.moonlight = {
  jade: person(jadeId),
  visits,
  first: Object.fromEntries(firsts.map((f) => [person(f.userId), f._min.createdAt.toISOString()])),
  refused: checkins.filter((c) => c.status !== "VERIFIED").map((c) => ({ reason: c.rejectReason, at: c.createdAt.toISOString() })),
  used: (await db.rewardRedemption.findMany({ where: { ...here, status: "REDEEMED" }, select: { verifiedAt: true, reward: { select: { title: true, costCents: true } } } })).map((r) => ({ title: r.reward.title, costCents: r.reward.costCents, at: r.verifiedAt.toISOString() })),
  seen: Object.entries(seen).map(([date, d]) => ({ date, ...d })),
  kinLevels: (await db.userKin.findMany({ where: { species: here, userId: { not: jadeId } }, select: { level: true } })).map((k) => k.level),
};
await db.$disconnect();

const admin = await session("admin");
snap.admin = { overview: await admin("/api/admin/overview"), config: await admin("/api/admin/config"), reports: await admin("/api/admin/reports"), businesses: {} };
for (const s of ["PENDING", "VERIFIED", "SUSPENDED", "REJECTED"]) snap.admin.businesses[s] = await admin(`/api/admin/businesses?status=${s}`);

writeFileSync(new URL("../src/data/snapshot.json", import.meta.url), JSON.stringify(snap));
console.log("captured", Object.keys(snap.businesses).length, "businesses,", snap.kins.entries.length, "species,", snap.quests.quests.length, "quests");

const media = new URL("../public/api/media/demo", import.meta.url);
rmSync(media, { recursive: true, force: true });
cpSync(new URL("../../storage/demo", import.meta.url), media, { recursive: true });
