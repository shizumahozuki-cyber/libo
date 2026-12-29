import "server-only";
import type { NextRequest } from "next/server";
import { isValidCoordinate, type LatLng } from "@/lib/game";

/** Optional viewer origin from ?lat=&lng= (used for distances only; never stored). */
export function originFromQuery(req: NextRequest): LatLng | null {
  const sp = req.nextUrl.searchParams;
  if (!sp.has("lat") || !sp.has("lng")) return null;
  const p = { lat: Number(sp.get("lat")), lng: Number(sp.get("lng")) };
  return isValidCoordinate(p) ? p : null;
}
