import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { db } from "@/server/db";

export const GET = route(async () => {
  const user = await requireUser();
  requireRole(user, "MODERATOR");
  const items = await db.report.findMany({ orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100, include: { reporter: { select: { email: true } } } });
  return json({ items });
});
