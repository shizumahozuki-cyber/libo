// Captures demo API responses from a running LIBO dev server (seeded) into src/data/snapshot.json.
import { writeFileSync } from "node:fs";
const BASE = process.env.BASE ?? "http://localhost:3000";
const ORIGIN = "lat=14.57101&lng=120.98665";

async function session(account) {
  const r = await fetch(`${BASE}/api/auth/demo`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ account }) });
  const cookie = r.headers.get("set-cookie").split(";")[0];
  return async (path) => {
    const res = await fetch(BASE + path, { headers: { cookie } });
    if (!res.ok) throw new Error(`${path} → ${res.status}`);
    return res.json();
  };
}

const snap = {};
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

const admin = await session("admin");
snap.admin = { overview: await admin("/api/admin/overview"), config: await admin("/api/admin/config"), reports: await admin("/api/admin/reports"), businesses: {} };
for (const s of ["PENDING", "VERIFIED", "SUSPENDED", "REJECTED"]) snap.admin.businesses[s] = await admin(`/api/admin/businesses?status=${s}`);

writeFileSync(new URL("../src/data/snapshot.json", import.meta.url), JSON.stringify(snap));
console.log("captured", Object.keys(snap.businesses).length, "businesses,", snap.kins.entries.length, "species,", snap.quests.quests.length, "quests");
