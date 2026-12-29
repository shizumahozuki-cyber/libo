import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { listQuestsForUser } from "@/server/services/quest.service";

export const GET = route(async () => json({ quests: await listQuestsForUser((await requireUser()).id) }));
