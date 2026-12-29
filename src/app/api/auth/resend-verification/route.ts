import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { sendVerificationEmail } from "@/server/services/auth.service";
import { enforceRateLimit } from "@/server/rate-limit";

export const POST = route(async () => {
  const user = await requireUser();
  enforceRateLimit(`verify-resend:${user.id}`, 3, 3_600_000);
  if (!user.emailVerified) await sendVerificationEmail(user.id, user.email);
  return json({ ok: true });
});
