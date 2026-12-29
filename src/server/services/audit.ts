import "server-only";
import type { Prisma } from "@prisma/client";
import { db, type Tx } from "../db";

export async function audit(
  entry: { actorId: string | null; action: string; entityType: string; entityId: string; metadata?: Prisma.InputJsonValue; ip?: string | null },
  tx: Tx | typeof db = db,
) {
  await tx.auditLog.create({ data: { ...entry, metadata: entry.metadata ?? {}, ip: entry.ip ?? null } });
}
