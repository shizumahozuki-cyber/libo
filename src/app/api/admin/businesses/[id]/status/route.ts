import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { setBusinessStatus, setStatusSchema } from "@/server/services/business-admin.service";

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  requireRole(user, "ADMIN");
  await setBusinessStatus(user, params.id, await parseBody(req, setStatusSchema));
  return json({ ok: true });
});
