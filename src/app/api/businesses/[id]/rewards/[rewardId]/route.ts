import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { setRewardActive } from "@/server/services/business-admin.service";

export const PATCH = route<{ id: string; rewardId: string }>(async (req, { params }) => {
  const { isActive } = await parseBody(req, z.object({ isActive: z.boolean() }).strict());
  await setRewardActive(await requireUser(), params.id, params.rewardId, isActive);
  return json({ ok: true });
});
