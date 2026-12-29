import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { startRedemption } from "@/server/services/reward.service";
import { enforceRateLimit } from "@/server/rate-limit";

/** `id` is the user's reward entitlement (UserReward) id. */
export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  enforceRateLimit(`redeem:${user.id}`, 10, 60_000);
  return json(await startRedemption(user.id, params.id), { status: 201 });
});
