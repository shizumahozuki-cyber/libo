import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getRedemptionStatus } from "@/server/services/reward.service";

export const GET = route<{ id: string }>(async (_req, { params }) => json(await getRedemptionStatus((await requireUser()).id, params.id)));
