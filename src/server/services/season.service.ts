import "server-only";
import type { SeasonDTO } from "@/types/dto";
import { db, type Tx } from "../db";

/** The season that is on at this moment. LIBO runs at most one at a time; if two overlap, the newer one wins. */
export function currentSeason(now = new Date(), tx: Tx | typeof db = db) {
  return tx.season.findFirst({
    where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
    orderBy: { startsAt: "desc" },
    include: { kinSpecies: { include: { evolutions: { orderBy: { stage: "asc" }, take: 1 } } } },
  });
}

export async function getSeason(now = new Date()): Promise<SeasonDTO | null> {
  const s = await currentSeason(now);
  if (!s) return null;
  const k = s.kinSpecies;
  return {
    slug: s.slug, name: s.name, tagline: s.tagline, story: s.story, theme: s.theme, startsAt: s.startsAt.toISOString(), endsAt: s.endsAt.toISOString(),
    kin: k?.evolutions[0] ? { slug: k.slug, name: k.name, title: k.title, artworkKey: k.evolutions[0].artworkKey, rarity: k.rarity } : null,
  };
}
