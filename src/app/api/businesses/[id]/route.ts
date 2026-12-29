import { route, json, parseBody } from "@/server/http";
import { getSessionUser, requireUser } from "@/server/auth/session";
import { getBusinessDetail } from "@/server/services/business.service";
import { updateBusiness, updateBusinessSchema } from "@/server/services/business-admin.service";
import { originFromQuery } from "@/server/request";
import { track } from "@/server/adapters/analytics";

export const GET = route<{ id: string }>(async (req, { params }) => {
  const user = await getSessionUser();
  const detail = await getBusinessDetail(params.id, user?.id ?? null, originFromQuery(req));
  track("business_viewed", { userId: user?.id, businessId: detail.id });
  return json(detail);
});

export const PATCH = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  await updateBusiness(user, params.id, await parseBody(req, updateBusinessSchema));
  return json({ ok: true });
});
