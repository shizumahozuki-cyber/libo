import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { listRewardsForUser } from "@/server/services/reward.service";
import { toRewardDTO } from "@/server/services/business.service";

export const GET = route(async () => {
  const user = await requireUser();
  const r = await listRewardsForUser(user.id);
  const ent = (e: (typeof r.available)[number]) => ({ id: e.id, status: e.status, cycle: e.cycle, unlockedAt: e.unlockedAt.toISOString(), expiresAt: e.expiresAt?.toISOString() ?? null, redeemedAt: e.redeemedAt?.toISOString() ?? null, reward: toRewardDTO(e.reward) });
  return json({
    available: r.available.map(ent),
    history: r.history.map(ent),
    locked: r.locked.map((l) => ({ reward: toRewardDTO(l.reward), requirement: l.requirement, progress: l.progress })),
  });
});
