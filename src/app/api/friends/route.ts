import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { addFriend, addFriendSchema, listFriends } from "@/server/services/friend.service";

export const GET = route(async () => json(await listFriends((await requireUser()).id)));

/** With a code from the friend's phone you're friends at once; with only a username they get asked first. */
export const POST = route(async (req) => {
  const user = await requireUser();
  return json(await addFriend(user.id, await parseBody(req, addFriendSchema)), { status: 201 });
});
