import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser, type SessionUser } from "./auth/session";
import { hasRole } from "./rbac";
import type { Role } from "@prisma/client";

/** For pages: signed-in and onboarded, else redirect. */
export async function requirePageUser(opts: { onboarded?: boolean } = { onboarded: true }): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/welcome");
  if (opts.onboarded !== false && !user.onboarded) redirect("/onboarding");
  return user;
}

export async function requirePageRole(min: Role): Promise<SessionUser> {
  const user = await requirePageUser();
  if (!hasRole(user, min)) redirect("/map");
  return user;
}
