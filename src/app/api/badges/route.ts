import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { listBadges } from "@/server/services/profile.service";

export const GET = route(async () => json({ badges: await listBadges((await requireUser()).id) }));
