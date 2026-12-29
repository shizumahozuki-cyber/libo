import { route, json } from "@/server/http";
import { getSpeciesPreview } from "@/server/services/kin.service";

export const GET = route<{ slug: string }>(async (_req, { params }) => json(await getSpeciesPreview(params.slug)));
