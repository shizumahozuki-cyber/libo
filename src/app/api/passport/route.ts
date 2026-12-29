import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getPassport } from "@/server/services/passport.service";

export const GET = route(async () => json({ cities: await getPassport((await requireUser()).id) }));
