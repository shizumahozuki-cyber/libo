import { route, json } from "@/server/http";
import { db } from "@/server/db";
import { getSeason } from "@/server/services/season.service";
import { googleEnabled, appleEnabled, isDemoMode } from "@/server/env";

/** Public reference data: categories, cities, the current season, enabled auth providers. */
export const GET = route(async () => {
  const [categories, cities, season] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, icon: true, color: true } }),
    db.city.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true, lat: true, lng: true, neighborhoods: { select: { slug: true, name: true, lat: true, lng: true }, orderBy: { name: "asc" } } } }),
    getSeason(),
  ]);
  return json({ categories, cities, auth: { google: googleEnabled, apple: appleEnabled }, demoMode: isDemoMode, season }, { headers: { "Cache-Control": "public, max-age=300" } });
});
