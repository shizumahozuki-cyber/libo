import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { db } from "@/server/db";

export const GET = route(async (req) => {
  const user = await requireUser();
  requireRole(user, "MODERATOR");
  const { status } = parseQuery(req, z.object({ status: z.enum(["DRAFT", "PENDING", "VERIFIED", "REJECTED", "SUSPENDED"]).optional() }));
  const items = await db.business.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, slug: true, name: true, legalName: true, status: true, statusReason: true, createdAt: true, phone: true, email: true, website: true, socialLinks: true, isDemo: true, category: { select: { name: true } }, city: { select: { name: true } }, owner: { select: { email: true } }, locations: { select: { address: true }, take: 1 } },
  });
  return json({ items });
});
