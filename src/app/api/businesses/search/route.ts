import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { getSessionUser } from "@/server/auth/session";
import { searchBusinesses } from "@/server/services/discovery.service";
import { originFromQuery } from "@/server/request";
import { track } from "@/server/adapters/analytics";

const schema = z.object({ q: z.string().trim().min(1).max(100), lat: z.string().optional(), lng: z.string().optional() });

export const GET = route(async (req) => {
  const { q } = parseQuery(req, schema);
  const user = await getSessionUser();
  const res = await searchBusinesses(q, originFromQuery(req), user?.id ?? null);
  track("search_performed", { userId: user?.id, properties: { results: res.results.length } });
  return json(res);
});
