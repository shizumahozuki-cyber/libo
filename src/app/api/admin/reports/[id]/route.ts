import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { db } from "@/server/db";
import { audit } from "@/server/services/audit";

const schema = z.object({ status: z.enum(["OPEN", "IN_REVIEW", "ACTIONED", "DISMISSED"]), resolution: z.string().trim().max(500).optional() }).strict();

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  requireRole(user, "MODERATOR");
  const input = await parseBody(req, schema);
  await db.report.update({ where: { id: params.id }, data: { ...input, handledBy: user.id } });
  await audit({ actorId: user.id, action: `report.${input.status.toLowerCase()}`, entityType: "Report", entityId: params.id });
  return json({ ok: true });
});
