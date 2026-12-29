import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { getSessionUser } from "@/server/auth/session";
import { findNearby } from "@/server/services/business.service";
import { Errors } from "@/server/errors";
import { originFromQuery } from "@/server/request";

const bool = z.enum(["1", "0", "true", "false"]).optional().transform((v) => v === "1" || v === "true");
const schema = z.object({
  lat: z.string(),
  lng: z.string(),
  radius: z.coerce.number().min(100).max(50_000).default(5000),
  categories: z.string().max(200).optional().transform((v) => (v ? v.split(",").filter(Boolean) : [])),
  openNow: bool,
  rewards: bool,
  quests: bool,
  isNew: bool,
  rareKins: bool,
});

export const GET = route(async (req) => {
  const q = parseQuery(req, schema);
  const origin = originFromQuery(req);
  if (!origin) throw Errors.invalid("A valid location is required.");
  const user = await getSessionUser();
  const items = await findNearby(origin, q.radius, q, user?.id ?? null);
  return json({ items });
});
