import "server-only";
import { localDateKey } from "@/lib/game";
import { db } from "../db";
import { getGameConfig } from "./config.service";

/** LIBO Passport: a stamp for every place visited, by town, with how many are still out there. */
export async function getPassport(userId: string) {
  const tz = (await getGameConfig()).streak.timezone;
  const [cities, first] = await Promise.all([
    db.city.findMany({ include: { _count: { select: { businesses: { where: { status: "VERIFIED", publishedAt: { not: null } } } } } }, orderBy: { name: "asc" } }),
    db.checkIn.findMany({ where: { userId, status: "VERIFIED" }, orderBy: { createdAt: "asc" }, distinct: ["businessId"], select: { createdAt: true, business: { select: { slug: true, name: true, cityId: true, category: { select: { icon: true, color: true } } } } } }),
  ]);
  return cities
    .map((c) => {
      const stamps = first.filter((v) => v.business.cityId === c.id).map((v) => ({ slug: v.business.slug, name: v.business.name, icon: v.business.category.icon, color: v.business.category.color, day: localDateKey(v.createdAt, tz) }));
      return { slug: c.slug, name: c.name, total: Math.max(c._count.businesses, stamps.length), stamps };
    })
    .filter((c) => c.total > 0)
    .sort((a, b) => b.stamps.length - a.stamps.length || a.name.localeCompare(b.name));
}
