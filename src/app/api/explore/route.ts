import { route, json } from "@/server/http";
import { getSessionUser } from "@/server/auth/session";
import { exploreFeed } from "@/server/services/discovery.service";
import { originFromQuery } from "@/server/request";

export const GET = route(async (req) => {
  const user = await getSessionUser();
  return json(await exploreFeed(user?.id ?? null, originFromQuery(req)));
});
