import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { createBusinessQuest, createQuestSchema } from "@/server/services/business-admin.service";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const q = await createBusinessQuest(await requireUser(), params.id, await parseBody(req, createQuestSchema));
  return json({ id: q.id }, { status: 201 });
});
