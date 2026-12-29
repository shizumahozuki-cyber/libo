import "server-only";
import QRCode from "qrcode";
import { z } from "zod";
import { displayStreak, localDateKey, SNACKS, startOfLocalDay, type Snack } from "@/lib/game";
import type { FriendDTO, FriendsDTO, PersonDTO } from "@/types/dto";
import { codeFromBytes, hmac, normalizeCode, safeEqual } from "../crypto";
import { db, type Tx } from "../db";
import { env } from "../env";
import { AppError, Errors } from "../errors";
import { enforceRateLimit } from "../rate-limit";
import { giveSnack } from "./care.service";
import { getGameConfig } from "./config.service";
import { notify } from "./notification.service";

const MAX_FRIENDS = 200;
const CODE_WINDOW_S = 300;

/** A pair is stored once, smaller id first. */
const pair = (a: string, b: string) => (a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a });
const ofPair = (a: string, b: string) => ({ userAId_userBId: pair(a, b) });

export async function friendIds(userId: string, tx: Tx | typeof db = db): Promise<string[]> {
  const rows = await tx.friendship.findMany({ where: { acceptedAt: { not: null }, OR: [{ userAId: userId }, { userBId: userId }] }, select: { userAId: true, userBId: true } });
  return rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
}

// ─── My code ───────────────────────────────────────────────────────────────
// Showing the code is how someone says yes, so scanning it makes you friends at once. It changes every
// five minutes, so a photo of it can't be passed around.
const codeFor = (userId: string, window: number) => codeFromBytes(hmac(`${env.AUTH_SECRET}:friend`, `${userId}:${window}`), 6);
const windowAt = (now: Date) => Math.floor(now.getTime() / 1000 / CODE_WINDOW_S);
export const friendQrPayload = (username: string, code: string) => `libo://friend/${username}?c=${code}`;

export async function myFriendCode(userId: string, now = new Date()) {
  const p = await db.profile.findUniqueOrThrow({ where: { userId }, select: { username: true } });
  const w = windowAt(now);
  const code = codeFor(userId, w);
  return { username: p.username, code, expiresAt: new Date((w + 1) * CODE_WINDOW_S * 1000).toISOString(), qrSvg: await QRCode.toString(friendQrPayload(p.username, code), { type: "svg", margin: 1, color: { dark: "#291D25", light: "#FFFFFF" } }) };
}

// ─── Asking and answering ──────────────────────────────────────────────────
export const addFriendSchema = z.object({ username: z.string().trim().toLowerCase().min(3).max(24), code: z.string().trim().max(12).optional() }).strict();

export async function addFriend(userId: string, input: z.infer<typeof addFriendSchema>, now = new Date()): Promise<{ status: "friends" | "asked"; person: PersonDTO }> {
  enforceRateLimit(`friend:${userId}`, 20, 60_000);
  const them = await db.profile.findFirst({ where: { username: input.username.replace(/^@/, ""), onboardedAt: { not: null }, user: { suspendedAt: null } } });
  if (!them) throw new AppError("NOT_FOUND", "We couldn't find anyone with that username. Check the spelling.", 404);
  if (them.userId === userId) throw new AppError("INVALID", "That's you! Ask your friend for their code.", 422);
  const person: PersonDTO = { id: them.userId, username: them.username, displayName: them.displayName, avatarUrl: them.avatarUrl };

  const w = windowAt(now);
  const inPerson = input.code ? [w, w - 1].some((x) => safeEqual(normalizeCode(input.code!), codeFor(them.userId, x))) : false;
  if (input.code && !inPerson) throw new AppError("CODE_EXPIRED", "That code is too old. Ask your friend to open it again.", 409);

  return db.$transaction(async (tx) => {
    const row = await tx.friendship.findUnique({ where: ofPair(userId, them.userId) });
    if (row?.acceptedAt) return { status: "friends" as const, person };
    const yes = inPerson || (row !== null && row.requestedById === them.userId);
    if (yes) {
      for (const id of [userId, them.userId]) if ((await friendIds(id, tx)).length >= MAX_FRIENDS) throw new AppError("FULL", "One of you already has as many friends as LIBO can hold.", 409);
      await tx.friendship.upsert({ where: ofPair(userId, them.userId), create: { ...pair(userId, them.userId), requestedById: userId, acceptedAt: now }, update: { acceptedAt: now } });
      const me = await tx.profile.findUniqueOrThrow({ where: { userId }, select: { displayName: true } });
      await notify([{ userId: them.userId, type: "FRIEND_ACTIVITY", title: `You and ${me.displayName} are friends`, body: "Check in at the same place and you both get extra XP.", href: "/friends" }], tx);
      return { status: "friends" as const, person };
    }
    if (row) return { status: "asked" as const, person };
    if (!them.allowFriendRequests) throw new AppError("CLOSED", "They only add friends in person. Scan the code on their phone.", 409);
    await tx.friendship.create({ data: { ...pair(userId, them.userId), requestedById: userId } });
    const me = await tx.profile.findUniqueOrThrow({ where: { userId }, select: { displayName: true } });
    await notify([{ userId: them.userId, type: "FRIEND_ACTIVITY", title: `${me.displayName} wants to be friends`, body: "Open Friends to answer.", href: "/friends" }], tx);
    return { status: "asked" as const, person };
  });
}

export async function acceptFriend(userId: string, otherId: string, now = new Date()) {
  const r = await db.friendship.updateMany({ where: { ...pair(userId, otherId), acceptedAt: null, requestedById: otherId }, data: { acceptedAt: now } });
  if (r.count !== 1) throw Errors.notFound("That request");
  const me = await db.profile.findUniqueOrThrow({ where: { userId }, select: { displayName: true } });
  await notify([{ userId: otherId, type: "FRIEND_ACTIVITY", title: `You and ${me.displayName} are friends`, body: "Check in at the same place and you both get extra XP.", href: "/friends" }]);
}

/** Says no to a request, takes one back, or ends a friendship. The other person isn't told. */
export async function removeFriend(userId: string, otherId: string) {
  await db.friendship.deleteMany({ where: pair(userId, otherId) });
}

// ─── The list ──────────────────────────────────────────────────────────────
export async function listFriends(userId: string, now = new Date()): Promise<FriendsDTO> {
  const cfg = await getGameConfig();
  const today = localDateKey(now, cfg.streak.timezone);
  const dayStart = startOfLocalDay(now, cfg.streak.timezone);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const rows = await db.friendship.findMany({ where: { OR: [{ userAId: userId }, { userBId: userId }] }, orderBy: { createdAt: "asc" } });
  const other = (r: (typeof rows)[number]) => (r.userAId === userId ? r.userBId : r.userAId);
  const [people, visits, sent] = await Promise.all([
    db.user.findMany({ where: { id: { in: rows.map(other) }, suspendedAt: null }, include: { profile: true, streak: true, activeKin: { include: { species: { include: { evolutions: true } } } } } }),
    db.checkIn.findMany({ where: { userId: { in: [userId, ...rows.filter((r) => r.acceptedAt).map(other)] }, status: "VERIFIED", createdAt: { gte: new Date(now.getTime() - 60 * 86_400_000) } }, orderBy: { createdAt: "desc" }, select: { userId: true, businessId: true, createdAt: true, business: { select: { name: true, slug: true } } } }),
    db.snackGift.findMany({ where: { fromId: userId, day: today }, select: { toId: true } }),
  ]);
  const places = (id: string) => new Set(visits.filter((v) => v.userId === id && v.createdAt >= weekAgo).map((v) => v.businessId)).size;
  const person = (id: string): PersonDTO[] => {
    const p = people.find((u) => u.id === id)?.profile;
    return p ? [{ id, username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl }] : [];
  };
  const friends = rows.filter((r) => r.acceptedAt).flatMap((r): FriendDTO[] => {
    const u = people.find((x) => x.id === other(r));
    if (!u?.profile) return [];
    const shares = u.profile.shareActivity && u.profile.visibility !== "PRIVATE";
    // Never "is there now": only visits from before today.
    const last = shares ? visits.find((v) => v.userId === u.id && v.createdAt < dayStart) : undefined;
    const evo = u.activeKin?.species.evolutions.find((e) => e.stage === u.activeKin!.stage);
    return [{
      id: u.id, username: u.profile.username, displayName: u.profile.displayName, avatarUrl: u.profile.avatarUrl, level: u.level,
      buddy: u.activeKin && evo ? { name: u.activeKin.species.name, artworkKey: evo.artworkKey } : null,
      streak: u.streak ? displayStreak(u.streak, today, cfg.streak.graceDays) : 0,
      placesThisWeek: shares ? places(u.id) : null,
      last: last ? { place: last.business, day: localDateKey(last.createdAt, cfg.streak.timezone) } : null,
      snackSent: sent.some((g) => g.toId === u.id),
    }];
  });
  const waiting = rows.filter((r) => !r.acceptedAt);
  return {
    me: { placesThisWeek: places(userId) },
    friends: friends.sort((a, b) => (b.placesThisWeek ?? -1) - (a.placesThisWeek ?? -1) || a.displayName.localeCompare(b.displayName)),
    incoming: waiting.filter((r) => r.requestedById !== userId).flatMap((r) => person(other(r))),
    outgoing: waiting.filter((r) => r.requestedById === userId).flatMap((r) => person(other(r))),
    together: { xp: cfg.play.togetherXp, minutes: cfg.play.togetherWindowMinutes },
  };
}

// ─── A snack for a friend's Kin ────────────────────────────────────────────
export const sendSnackSchema = z.object({ snack: z.enum(SNACKS) }).strict();

export async function sendSnack(userId: string, friendId: string, snack: Snack, now = new Date()) {
  const cfg = await getGameConfig();
  const day = localDateKey(now, cfg.streak.timezone);
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    const row = await tx.friendship.findUnique({ where: ofPair(userId, friendId) });
    if (!row?.acceptedAt) throw new AppError("NOT_FRIENDS", "You can only send snacks to friends.", 403);
    if (await tx.snackGift.findUnique({ where: { fromId_toId_day: { fromId: userId, toId: friendId, day } } })) throw new AppError("ALREADY_SENT", "You already sent them a snack today.", 409);
    const mine = await tx.userSnack.updateMany({ where: { userId, snack, count: { gt: 0 } }, data: { count: { decrement: 1 } } });
    if (mine.count !== 1) throw new AppError("NO_SNACK", "You're out of those. Every visit brings a new snack.", 409);
    await tx.snackGift.create({ data: { fromId: userId, toId: friendId, snack, day, createdAt: now } });
    await giveSnack(tx, friendId, snack);
    const me = await tx.profile.findUniqueOrThrow({ where: { userId }, select: { displayName: true } });
    await notify([{ userId: friendId, type: "FRIEND_ACTIVITY", title: `${me.displayName} sent you a snack`, body: "It's in your bag. Your Kin will love it.", href: "/kins" }], tx);
  });
}
