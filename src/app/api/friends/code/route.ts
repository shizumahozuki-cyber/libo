import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { myFriendCode } from "@/server/services/friend.service";

export const GET = route(async () => json(await myFriendCode((await requireUser()).id)));
