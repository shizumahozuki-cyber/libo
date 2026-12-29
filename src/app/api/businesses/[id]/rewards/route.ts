import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { createReward, createRewardSchema } from "@/server/services/business-admin.service";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const r = await createReward(await requireUser(), params.id, await parseBody(req, createRewardSchema));
  return json({ id: r.id }, { status: 201 });
});
