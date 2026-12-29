import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getBusinessForEditing } from "@/server/services/business-admin.service";

/** Full editable record for the business dashboard (staff only). Excludes the check-in secret. */
export const GET = route<{ id: string }>(async (_req, { params }) => {
  const { checkinSecret: _secret, ...b } = await getBusinessForEditing(await requireUser(), params.id);
  return json(b);
});
