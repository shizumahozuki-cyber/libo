import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { recentActivity } from "@/server/services/profile.service";

export const GET = route(async () => json({ items: await recentActivity((await requireUser()).id) }));
