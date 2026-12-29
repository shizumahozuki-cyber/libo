import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { setActiveKin } from "@/server/services/kin.service";

export const POST = route<{ id: string }>(async (_req, { params }) => {
  await setActiveKin((await requireUser()).id, params.id);
  return json({ ok: true });
});
