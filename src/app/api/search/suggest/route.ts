import { z } from "zod";
import { route, json, parseQuery } from "@/server/http";
import { searchSuggestions } from "@/server/services/discovery.service";

const schema = z.object({ q: z.string().max(100).default("") });

export const GET = route(async (req) => json(await searchSuggestions(parseQuery(req, schema).q)));
