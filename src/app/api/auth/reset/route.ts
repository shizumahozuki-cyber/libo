import { route, parseBody, json, clientIp } from "@/server/http";
import { resetPassword, resetSchema } from "@/server/services/auth.service";
import { createSession } from "@/server/auth/session";
import { enforceRateLimit } from "@/server/rate-limit";

export const POST = route(async (req) => {
  enforceRateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000);
  const { token, password } = await parseBody(req, resetSchema);
  const userId = await resetPassword(token, password);
  await createSession(userId);
  return json({ ok: true });
});
