import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { acceptFriend, removeFriend } from "@/server/services/friend.service";

/** Say yes to a request. */
export const POST = route<{ id: string }>(async (_req, { params }) => {
  await acceptFriend((await requireUser()).id, params.id);
  return json({ ok: true });
});

/** Say no, take a request back, or end a friendship. */
export const DELETE = route<{ id: string }>(async (_req, { params }) => {
  await removeFriend((await requireUser()).id, params.id);
  return json({ ok: true });
});
