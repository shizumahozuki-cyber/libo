import { route, json } from "@/server/http";
import { db } from "@/server/db";
import { googleEnabled, appleEnabled, isDemoMode } from "@/server/env";

/** Public reference data: categories, cities, enabled auth providers. */
export const GET = route(async () => {
  const [categories, cities] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, icon: true, color: true } }),
    db.city.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true, lat: true, lng: true, neighborhoods: { select: { slug: true, name: true, lat: true, lng: true }, orderBy: { name: "asc" } } } }),
  ]);
  return json({ categories, cities, auth: { google: googleEnabled, apple: appleEnabled }, demoMode: isDemoMode }, { headers: { "Cache-Control": "public, max-age=300" } });
});
