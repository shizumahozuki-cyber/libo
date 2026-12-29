import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getCollection } from "@/server/services/kin.service";

export const GET = route(async () => json(await getCollection((await requireUser()).id)));
