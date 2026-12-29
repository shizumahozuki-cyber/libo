import "server-only";
import { z } from "zod";
import { favouriteOf, feed, heartsNow, localDateKey, pet, SNACK_LIMIT, SNACKS, trickLearned, type Snack } from "@/lib/game";
import type { CareDTO, CareResultDTO, PantryDTO } from "@/types/dto";
import { db, type Tx } from "../db";
import { AppError, Errors } from "../errors";
import { enforceRateLimit } from "../rate-limit";
import { getGameConfig } from "./config.service";

export const careSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("feed"), snack: z.enum(SNACKS) }).strict(),
  z.object({ action: z.literal("pet") }).strict(),
]);

export async function getPantry(userId: string, tx: Tx | typeof db = db): Promise<PantryDTO> {
  const rows = await tx.userSnack.findMany({ where: { userId } });
  return Object.fromEntries(SNACKS.map((s) => [s, rows.find((r) => r.snack === s)?.count ?? 0])) as PantryDTO;
}

/** Puts a snack in someone's bag. A full bag stays full. */
export async function giveSnack(tx: Tx, userId: string, snack: Snack) {
  await tx.userSnack.upsert({ where: { userId_snack: { userId, snack } }, create: { userId, snack, count: 1 }, update: { count: { increment: 1 } } });
  await tx.userSnack.updateMany({ where: { userId, snack, count: { gt: SNACK_LIMIT } }, data: { count: SNACK_LIMIT } });
}

export function toCareDTO(uk: { hearts: number; heartsAt: Date; fed: number; pettedOn: string | null }, species: { slug: string; favouriteSnack: string | null }, today: string, now: Date): CareDTO {
  return { hearts: heartsNow(uk, now), fed: uk.fed, favourite: favouriteOf(species), pettedToday: uk.pettedOn === today };
}

/** Feed or greet a Kin. The snack leaves the bag and the hearts go up together, or neither happens. */
export async function careForKin(userId: string, userKinId: string, input: z.infer<typeof careSchema>, now = new Date()): Promise<CareResultDTO> {
  enforceRateLimit(`care:${userId}`, 60, 60_000);
  const today = localDateKey(now, (await getGameConfig()).streak.timezone);
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const uk = await tx.userKin.findUnique({ where: { id: userKinId }, include: { species: true } });
    if (!uk || uk.userId !== userId) throw Errors.notFound("That Kin");
    if (input.action === "feed") {
      const eaten = await tx.userSnack.updateMany({ where: { userId, snack: input.snack, count: { gt: 0 } }, data: { count: { decrement: 1 } } });
      if (eaten.count !== 1) throw new AppError("NO_SNACK", "You're out of those. Every visit brings a new snack.", 409);
    }
    const after = input.action === "feed" ? feed(uk, input.snack, favouriteOf(uk.species), now) : pet(uk, today, now);
    await tx.userKin.update({ where: { id: uk.id }, data: { hearts: after.hearts, heartsAt: after.heartsAt, fed: after.fed, pettedOn: after.pettedOn, lastInteractAt: now } });
    return { care: toCareDTO(after, uk.species, today, now), snacks: await getPantry(userId, tx), learned: trickLearned(uk.fed, after.fed) };
  });
}
