import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { careForKin, careSchema } from "@/server/services/care.service";

/** Feed a Kin a snack from your bag, or say hello. */
export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  return json(await careForKin(user.id, params.id, await parseBody(req, careSchema)));
});
