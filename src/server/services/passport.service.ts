import "server-only";
import { db } from "../db";

/** LIBO Passport: places visited per city and neighbourhood vs. what's on the map. */
export async function getPassport(userId: string) {
  const [cities, visited] = await Promise.all([
    db.city.findMany({
      include: {
        neighborhoods: { include: { _count: { select: { businesses: { where: { status: "VERIFIED", publishedAt: { not: null } } } } } } },
        _count: { select: { businesses: { where: { status: "VERIFIED", publishedAt: { not: null } } } } },
      },
      orderBy: { name: "asc" },
    }),
    db.checkIn.findMany({ where: { userId, status: "VERIFIED" }, distinct: ["businessId"], select: { business: { select: { cityId: true, neighborhoodId: true } } } }),
  ]);
  return cities
    .map((c) => {
      const inCity = visited.filter((v) => v.business.cityId === c.id);
      const goal = c.passportGoal ?? c._count.businesses;
      return {
        slug: c.slug,
        name: c.name,
        visited: inCity.length,
        total: Math.max(goal, c._count.businesses),
        available: c._count.businesses,
        neighborhoods: c.neighborhoods
          .filter((n) => n._count.businesses > 0)
          .map((n) => ({ slug: n.slug, name: n.name, visited: inCity.filter((v) => v.business.neighborhoodId === n.id).length, total: n._count.businesses }))
          .sort((a, b) => b.visited / b.total - a.visited / a.total),
      };
    })
    .filter((c) => c.available > 0);
}
