import { route, json, parseQuery } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getLeaderboard, leaderboardQuerySchema } from "@/server/services/leaderboard.service";

export const GET = route(async (req) => json(await getLeaderboard((await requireUser()).id, parseQuery(req, leaderboardQuerySchema))));
