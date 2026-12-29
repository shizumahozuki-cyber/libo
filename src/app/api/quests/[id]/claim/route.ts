import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { claimQuest } from "@/server/services/quest.service";
import { track } from "@/server/adapters/analytics";

export const POST = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const res = await claimQuest(user.id, params.id);
  track("quest_claimed", { userId: user.id, properties: { questId: params.id, xp: res.xp } });
  return json(res);
});
