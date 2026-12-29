import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { db } from "@/server/db";

export const GET = route(async () => {
  const user = await requireUser();
  requireRole(user, "MODERATOR");
  const since = new Date(Date.now() - 7 * 86_400_000);
  const [users, businesses, pending, openReports, checkins, flagged, redemptions, audits] = await Promise.all([
    db.user.count(),
    db.business.count({ where: { status: "VERIFIED" } }),
    db.business.count({ where: { status: "PENDING" } }),
    db.report.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
    db.checkIn.count({ where: { status: "VERIFIED", createdAt: { gte: since } } }),
    db.checkIn.findMany({ where: { status: "FLAGGED" }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, createdAt: true, rejectReason: true, flags: true, user: { select: { email: true } }, business: { select: { name: true } } } }),
    db.rewardRedemption.count({ where: { status: "REDEEMED", verifiedAt: { gte: since } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 25, select: { id: true, action: true, entityType: true, entityId: true, createdAt: true, actor: { select: { email: true } } } }),
  ]);
  return json({ users, businesses, pending, openReports, checkins7d: checkins, redemptions7d: redemptions, flagged, audits });
});
