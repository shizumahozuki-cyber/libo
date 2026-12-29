import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { checkinInputSchema, performCheckin } from "@/server/services/checkin.service";

/** The client sends only raw readings (coordinates, accuracy, optional in-store code). The server decides everything. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await parseBody(req, checkinInputSchema);
  const result = await performCheckin(user.id, input);
  return json(result, { status: result.ok ? 201 : 422 });
});
