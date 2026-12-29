import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { db } from "@/server/db";
import { enforceRateLimit } from "@/server/rate-limit";

const schema = z
  .object({
    targetType: z.enum(["BUSINESS", "USER", "REVIEW", "REWARD", "EVENT"]),
    targetId: z.string().min(1).max(40),
    reason: z.enum(["FAKE_BUSINESS", "INAPPROPRIATE_CONTENT", "INCORRECT_INFORMATION", "ABUSE", "SPAM", "FRAUDULENT_REWARD", "OTHER"]),
    details: z.string().trim().max(1000).optional(),
  })
  .strict();

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`report:${user.id}`, 10, 3_600_000);
  const input = await parseBody(req, schema);
  await db.report.create({ data: { ...input, reporterId: user.id } });
  return json({ ok: true }, { status: 201 });
});
