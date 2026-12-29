import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getUserKinDetail } from "@/server/services/kin.service";
import { track } from "@/server/adapters/analytics";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const detail = await getUserKinDetail(user.id, params.id);
  track("kin_viewed", { userId: user.id, properties: { speciesId: detail.species.id } });
  return json(detail);
});
