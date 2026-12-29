import { route, parseBody, json, clientIp } from "@/server/http";
import { forgotSchema, requestPasswordReset } from "@/server/services/auth.service";
import { enforceRateLimit } from "@/server/rate-limit";

export const POST = route(async (req) => {
  enforceRateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000);
  const { email } = await parseBody(req, forgotSchema);
  await requestPasswordReset(email);
  return json({ ok: true });
});
