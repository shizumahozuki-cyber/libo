import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { getCheckinCode } from "@/server/services/business-admin.service";

export const GET = route<{ id: string }>(async (_req, { params }) => json(await getCheckinCode(await requireUser(), params.id), { headers: { "Cache-Control": "no-store" } }));
