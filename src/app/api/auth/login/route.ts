import { route, parseBody, json, clientIp } from "@/server/http";
import { login, loginSchema } from "@/server/services/auth.service";
import { createSession } from "@/server/auth/session";
import { enforceRateLimit } from "@/server/rate-limit";
import { db } from "@/server/db";

export const POST = route(async (req) => {
  const input = await parseBody(req, loginSchema);
  enforceRateLimit(`login:${clientIp(req)}`, 20, 15 * 60_000);
  enforceRateLimit(`login:${input.email}`, 8, 15 * 60_000);
  const user = await login(input);
  await createSession(user.id);
  const profile = await db.profile.findUnique({ where: { userId: user.id }, select: { onboardedAt: true } });
  const next = !profile?.onboardedAt ? "/onboarding" : user.role === "BUSINESS_OWNER" || user.role === "BUSINESS_STAFF" ? "/business" : "/map";
  return json({ ok: true, next });
});
