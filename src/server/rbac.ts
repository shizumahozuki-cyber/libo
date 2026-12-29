import "server-only";
import type { Role, StaffRole } from "@prisma/client";
import { db } from "./db";
import { Errors } from "./errors";
import type { SessionUser } from "./auth/session";

const RANK: Record<Role, number> = { USER: 0, BUSINESS_STAFF: 1, BUSINESS_OWNER: 2, MODERATOR: 3, ADMIN: 4, SUPER_ADMIN: 5 };

export const hasRole = (u: Pick<SessionUser, "role">, min: Role) => RANK[u.role] >= RANK[min];

export function requireRole(u: SessionUser, min: Role) {
  if (!hasRole(u, min)) throw Errors.forbidden();
}

export const isStaffAdmin = (u: Pick<SessionUser, "role">) => hasRole(u, "ADMIN");

const STAFF_RANK: Record<StaffRole, number> = { STAFF: 0, MANAGER: 1, OWNER: 2 };

/**
 * Authorise an action on a business. Admins pass. Otherwise the user must be
 * on the business's staff with at least `min` role.
 */
export async function requireBusinessAccess(u: SessionUser, businessId: string, min: StaffRole = "STAFF") {
  if (isStaffAdmin(u)) return { role: "OWNER" as StaffRole };
  const staff = await db.businessStaff.findUnique({ where: { businessId_userId: { businessId, userId: u.id } } });
  if (!staff || STAFF_RANK[staff.role] < STAFF_RANK[min]) throw Errors.forbidden();
  return staff;
}
