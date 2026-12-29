import "server-only";
import { kinLevelProgress, localDateKey, RARITY_ORDER } from "@/lib/game";
import type { KinSpeciesDTO, UserKinProgressDTO } from "@/types/dto";
import { db } from "../db";
import { AppError, Errors } from "../errors";
import { getPantry, toCareDTO } from "./care.service";
import { getGameConfig } from "./config.service";
import { toRewardDTO, toSpeciesDTO } from "./business.service";

const speciesInclude = { evolutions: true, business: { select: { id: true, slug: true, name: true } }, category: true } as const;

export interface CollectionEntry {
  species: KinSpeciesDTO;
  owned: UserKinProgressDTO | null;
}

/** All Kins in the world, with the user's progress where owned. Unowned ones render as silhouettes. */
export async function getCollection(userId: string): Promise<{ entries: CollectionEntry[]; owned: number; total: number }> {
  const cfg = await getGameConfig();
  const [species, mine, user] = await Promise.all([
    db.kinSpecies.findMany({ where: { isActive: true }, include: speciesInclude }),
    db.userKin.findMany({ where: { userId } }),
    db.user.findUnique({ where: { id: userId }, select: { activeKinId: true } }),
  ]);
  const entries = species
    .map((s) => {
      const uk = mine.find((m) => m.speciesId === s.id);
      return {
        species: toSpeciesDTO(s),
        owned: uk ? toProgress(uk, s.maxLevel, user?.activeKinId ?? null, cfg) : null,
      };
    })
    .sort((a, b) => Number(Boolean(b.owned)) - Number(Boolean(a.owned)) || RARITY_ORDER[a.species.rarity] - RARITY_ORDER[b.species.rarity] || a.species.name.localeCompare(b.species.name));
  return { entries, owned: mine.length, total: species.length };
}

function toProgress(
  uk: { id: string; level: number; xp: number; stage: number; cycle: number; status: "ACTIVE" | "MAXED" | "RESET"; visits: number; obtainedAt: Date },
  maxLevel: number,
  activeKinId: string | null,
  cfg: Awaited<ReturnType<typeof getGameConfig>>,
): UserKinProgressDTO {
  const p = kinLevelProgress(uk.xp, uk.level, maxLevel, cfg.kin);
  return { id: uk.id, level: uk.level, xp: uk.xp, stage: uk.stage, cycle: uk.cycle, status: uk.status, visits: uk.visits, ratio: p.ratio, xpToNext: p.xpToNext, isActiveCompanion: activeKinId === uk.id, obtainedAt: uk.obtainedAt.toISOString() };
}

export async function getUserKinDetail(userId: string, userKinId: string) {
  const cfg = await getGameConfig();
  const uk = await db.userKin.findUnique({
    where: { id: userKinId },
    include: {
      species: { include: { ...speciesInclude, rewards: { where: { isActive: true }, include: { business: { select: { id: true, slug: true, name: true } }, kinSpecies: { select: { slug: true, name: true } } } } } },
      cycles: { orderBy: { cycle: "desc" } },
      checkIns: { where: { status: "VERIFIED" }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, createdAt: true, kinXpEarned: true, business: { select: { name: true, slug: true } } } },
    },
  });
  if (!uk || uk.userId !== userId) throw Errors.notFound("That Kin");
  const user = await db.user.findUnique({ where: { id: userId }, select: { activeKinId: true } });
  return {
    species: toSpeciesDTO(uk.species),
    progress: toProgress(uk, uk.species.maxLevel, user?.activeKinId ?? null, cfg),
    evolutionRecord: uk.cycles.map((c) => ({ cycle: c.cycle, completedAt: c.completedAt.toISOString(), visits: c.visits })),
    visits: uk.checkIns.map((c) => ({ id: c.id, at: c.createdAt.toISOString(), kinXp: c.kinXpEarned, business: c.business })),
    rewards: uk.species.rewards.map(toRewardDTO),
    care: toCareDTO(uk, uk.species, localDateKey(new Date(), cfg.streak.timezone), new Date()),
    snacks: await getPantry(userId),
  };
}

/** Public species detail for Kins the user hasn't found yet (no lore spoilers beyond the first form). */
export async function getSpeciesPreview(slug: string) {
  const s = await db.kinSpecies.findUnique({ where: { slug }, include: speciesInclude });
  if (!s || !s.isActive) throw Errors.notFound("That Kin");
  const dto = toSpeciesDTO(s);
  return { ...dto, evolutions: dto.evolutions.map((e, i) => (i === 0 ? e : { ...e, name: "???", description: "Evolve to reveal." })) };
}

export async function setActiveKin(userId: string, userKinId: string) {
  const uk = await db.userKin.findUnique({ where: { id: userKinId } });
  if (!uk || uk.userId !== userId) throw Errors.notFound("That Kin");
  if (uk.status === "RESET") throw new AppError("INVALID", "That Kin can't be your companion right now.", 409);
  await db.user.update({ where: { id: userId }, data: { activeKinId: uk.id } });
}
