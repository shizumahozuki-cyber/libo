import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { verifyRedemption } from "@/server/services/reward.service";
import { enforceRateLimit } from "@/server/rate-limit";

const schema = z.object({ code: z.string().trim().min(4).max(12).optional(), token: z.string().min(20).max(200).optional() }).strict().refine((v) => v.code || v.token, "Enter the code shown on the explorer's phone.");

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  // Brute-force protection on short codes.
  enforceRateLimit(`verify:${params.id}:${user.id}`, 20, 60_000);
  return json(await verifyRedemption(user, params.id, await parseBody(req, schema)));
});
