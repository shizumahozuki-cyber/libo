import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { listNotifications, markAllRead } from "@/server/services/notification.service";

export const GET = route(async (req) => {
  const { cursor } = parseQuery(req, z.object({ cursor: z.string().max(40).optional() }));
  return json(await listNotifications((await requireUser()).id, cursor));
});

export const POST = route(async () => {
  await markAllRead((await requireUser()).id);
  return json({ ok: true });
});
