import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { toggleSaved } from "@/server/services/business.service";
import { track } from "@/server/adapters/analytics";

export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const res = await toggleSaved(user.id, params.id);
  if (res.saved) track("business_saved", { userId: user.id, businessId: params.id });
  return json(res);
});
