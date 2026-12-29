import "server-only";
import type { NotificationType, Prisma } from "@prisma/client";
import { db, type Tx } from "../db";
import { deliverPush } from "../adapters/push";

export interface NewNotification {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  href?: string;
  data?: Prisma.InputJsonValue;
}

export async function notify(items: NewNotification[], tx: Tx | typeof db = db) {
  if (!items.length) return;
  await tx.notification.createMany({ data: items.map((n) => ({ ...n, data: n.data ?? {} })) });
  // Push is best-effort and only for opted-in users; not awaited inside the transaction path.
  for (const n of items) void deliverPush(n.userId, n.title, n.body);
}

export async function listNotifications(userId: string, cursor?: string, take = 20) {
  const rows = await db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const unread = await db.notification.count({ where: { userId, readAt: null } });
  return { items: rows.slice(0, take), nextCursor: rows.length > take ? rows[take - 1]!.id : null, unread };
}

export async function markAllRead(userId: string) {
  await db.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
