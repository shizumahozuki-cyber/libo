import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import type { SessionUser } from "@/server/auth/session";
import { resetRateLimits } from "@/server/rate-limit";

export const db = new PrismaClient();
export const SHOP = { lat: 14.57093, lng: 120.98672 };
export const near = (dLat = 0.0001) => ({ lat: SHOP.lat + dLat, lng: SHOP.lng, accuracyM: 12 });
export const day = (n: number, hour = 12) => new Date(Date.UTC(2026, 10, 1 + n, hour - 8)); // Manila-local noon on Nov (1+n)

let seq = 0;
const uid = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;

export async function makeUser(role: "USER" | "BUSINESS_OWNER" | "ADMIN" = "USER") {
  const id = uid();
  return db.user.create({ data: { email: `u${id}@test.libo`, role, profile: { create: { username: `u${id}`, displayName: `User ${id}`, onboardedAt: new Date() } } } });
}

export const asSession = (u: { id: string; email: string; role: SessionUser["role"] }): SessionUser => ({ id: u.id, email: u.email, role: u.role, emailVerified: new Date(), isDemo: false, onboarded: true, displayName: "x", username: "x" });

/** A verified, published café with a 3-level Kin, a max-level reward and a 2-visit quest. */
export async function makeWorld() {
  resetRateLimits();
  const id = uid();
  const owner = await makeUser("BUSINESS_OWNER");
  const category = await db.category.upsert({ where: { slug: "coffee" }, create: { slug: "coffee", name: "Coffee", icon: "coffee", color: "#8A5A3B" }, update: {} });
  const city = await db.city.upsert({ where: { slug: "manila" }, create: { slug: "manila", name: "Manila", lat: 14.59, lng: 120.98 }, update: {} });
  const business = await db.business.create({
    data: {
      slug: `cafe-${id}`, name: `Cafe ${id}`, description: "Test café", status: "VERIFIED", publishedAt: new Date(), ownerId: owner.id, categoryId: category.id, cityId: city.id,
      checkinSecret: randomBytes(16).toString("hex"),
      locations: { create: { address: "Test St", lat: SHOP.lat, lng: SHOP.lng, radiusM: 80 } },
      staff: { create: { userId: owner.id, role: "OWNER" } },
    },
  });
  const species = await db.kinSpecies.create({
    data: {
      slug: `kin-${id}`, name: "Testbrew", title: "Test Kin", businessId: business.id, categoryId: category.id, personality: "p", lore: "l", maxLevel: 3,
      ability: { type: "category_xp_bonus", name: "Brew Boost", description: "", categories: ["coffee"], percent: 20, maxPerCheckin: 30 },
      evolutions: { create: [{ stage: 1, name: "Baby", minLevel: 1, artworkKey: "bigbrew-1", description: "" }, { stage: 2, name: "Teen", minLevel: 2, artworkKey: "bigbrew-2", description: "" }, { stage: 3, name: "King", minLevel: 3, artworkKey: "bigbrew-3", description: "" }] },
    },
  });
  const reward = await db.reward.create({ data: { businessId: business.id, kinSpeciesId: species.id, resetsKin: true, title: "Free drink", description: "d", terms: "t", requirement: { type: "kin_level", level: 3 }, inventory: 10, validityDays: 30 } });
  const quest = await db.quest.create({ data: { slug: `q-${id}`, title: "Regular", description: "d", type: "BUSINESS", businessId: business.id, requirements: [{ type: "visit_business", businessId: business.id, count: 2 }], reward: { xp: 250 } } });
  return { owner, business, species, reward, quest };
}
