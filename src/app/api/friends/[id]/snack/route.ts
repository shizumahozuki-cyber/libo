import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { sendSnack, sendSnackSchema } from "@/server/services/friend.service";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  await sendSnack(user.id, params.id, (await parseBody(req, sendSnackSchema)).snack);
  return json({ ok: true }, { status: 201 });
});
