import { route, json } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { recentRedemptions } from "@/server/services/business-admin.service";

export const GET = route<{ id: string }>(async (_req, { params }) => json({ items: await recentRedemptions(await requireUser(), params.id) }));
