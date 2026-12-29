import { route, parseBody, json } from "@/server/http";
import { verifyEmail, verifySchema } from "@/server/services/auth.service";

export const POST = route(async (req) => {
  const { token } = await parseBody(req, verifySchema);
  await verifyEmail(token);
  return json({ ok: true });
});
