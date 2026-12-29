import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { registerBusiness, registerBusinessSchema, getManagedBusinesses } from "@/server/services/business-admin.service";
import { enforceRateLimit } from "@/server/rate-limit";

export const GET = route(async () => json({ businesses: await getManagedBusinesses(await requireUser()) }));

export const POST = route(async (req) => {
  const user = await requireUser();
  enforceRateLimit(`biz-register:${user.id}`, 5, 86_400_000);
  const b = await registerBusiness(user, await parseBody(req, registerBusinessSchema));
  return json({ id: b.id, slug: b.slug, status: b.status }, { status: 201 });
});
