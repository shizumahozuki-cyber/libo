import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { setBusinessKin, setKinSchema } from "@/server/services/business-admin.service";

export const PUT = route<{ id: string }>(async (req, { params }) => {
  const s = await setBusinessKin(await requireUser(), params.id, await parseBody(req, setKinSchema));
  return json({ id: s.id, slug: s.slug });
});
