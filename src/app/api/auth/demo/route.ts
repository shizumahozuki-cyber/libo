import { z } from "zod";
import { route, parseBody, json } from "@/server/http";
import { createSession } from "@/server/auth/session";
import { isDemoMode } from "@/server/env";
import { db } from "@/server/db";
import { Errors } from "@/server/errors";

/** DEMO MODE ONLY: sign in as a seeded demo account. Disabled unless LIBO_DEMO_MODE=true, and always in production. */
const schema = z.object({ account: z.enum(["explorer", "business", "admin"]) }).strict();
const EMAILS = { explorer: "jade@demo.libo.app", business: "owner@moonlight.demo.libo.app", admin: "admin@demo.libo.app" } as const;

export const POST = route(async (req) => {
  if (!isDemoMode) throw Errors.notFound();
  const { account } = await parseBody(req, schema);
  const user = await db.user.findUnique({ where: { email: EMAILS[account] } });
  if (!user?.isDemo) throw Errors.notFound("Demo account");
  await createSession(user.id);
  return json({ ok: true, next: account === "business" ? "/business" : account === "admin" ? "/admin" : "/map" });
});
