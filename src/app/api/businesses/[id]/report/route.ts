import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getWeekReport } from "@/server/services/business-admin.service";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const { weeksAgo } = parseQuery(req, z.object({ weeksAgo: z.coerce.number().int().min(0).max(26).default(0) }));
  return json(await getWeekReport(await requireUser(), params.id, weeksAgo));
});
