import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getBusinessAnalytics } from "@/server/services/business-admin.service";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const { days } = parseQuery(req, z.object({ days: z.coerce.number().int().min(7).max(90).default(30) }));
  return json(await getBusinessAnalytics(await requireUser(), params.id, days));
});
