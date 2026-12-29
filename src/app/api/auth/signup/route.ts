import { route, parseBody, json, clientIp } from "@/server/http";
import { signup, signupSchema } from "@/server/services/auth.service";
import { createSession } from "@/server/auth/session";
import { enforceRateLimit } from "@/server/rate-limit";
import { isDemoMode } from "@/server/env";

export const POST = route(async (req) => {
  // Strict in production; relaxed in local demo mode where every test signup shares one IP.
  enforceRateLimit(`signup:${clientIp(req)}`, isDemoMode ? 500 : 10, 3_600_000);
  const input = await parseBody(req, signupSchema);
  const user = await signup(input);
  await createSession(user.id);
  return json({ ok: true, next: "/onboarding" }, { status: 201 });
});
