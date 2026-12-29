import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { createEvent, createEventSchema } from "@/server/services/business-admin.service";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const e = await createEvent(await requireUser(), params.id, await parseBody(req, createEventSchema));
  return json({ id: e.id }, { status: 201 });
});
