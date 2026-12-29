import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { getSessionUser } from "@/server/auth/session";
import { CLIENT_TRACKABLE, trackMany, type AnalyticsEventName } from "@/server/adapters/analytics";
import { enforceRateLimit } from "@/server/rate-limit";
import { clientIp } from "@/server/http";

/** Client-originated analytics. Only a small allow-list of UI events; game events are tracked server-side. */
const schema = z
  .object({
    events: z
      .array(z.object({ name: z.string().max(40), businessId: z.string().max(40).optional(), properties: z.record(z.string(), z.union([z.string().max(100), z.number(), z.boolean()])).optional() }))
      .max(50),
  })
  .strict();

export const POST = route(async (req) => {
  enforceRateLimit(`analytics:${clientIp(req)}`, 60, 60_000);
  const user = await getSessionUser();
  const { events } = await parseBody(req, schema);
  trackMany(
    events
      .filter((e): e is typeof e & { name: AnalyticsEventName } => (CLIENT_TRACKABLE as string[]).includes(e.name))
      .map((e) => ({ name: e.name, payload: { userId: user?.id ?? null, businessId: e.businessId ?? null, properties: e.properties ?? {} } })),
  );
  return json({ ok: true });
});
