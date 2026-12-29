import { z } from "zod";
import { route, json, parseBody } from "@/server/http";
import { requireUser } from "@/server/auth/session";
import { requireRole } from "@/server/rbac";
import { getGameConfig, setGameConfig } from "@/server/services/config.service";
import { gameConfigSchema, type GameConfigKey } from "@/lib/game/config";
import { audit } from "@/server/services/audit";
import { toJson } from "@/server/json";

export const GET = route(async () => {
  const user = await requireUser();
  requireRole(user, "ADMIN");
  return json(await getGameConfig());
});

const schema = z.object({ key: z.enum(["xp", "levels", "kin", "checkin", "streak"]), value: z.unknown() }).strict();

export const PATCH = route(async (req) => {
  const user = await requireUser();
  requireRole(user, "ADMIN");
  const { key, value } = await parseBody(req, schema);
  const parsed = gameConfigSchema.shape[key as GameConfigKey].parse(value);
  await setGameConfig(key, parsed as never, user.id);
  await audit({ actorId: user.id, action: "config.updated", entityType: "GameConfig", entityId: key, metadata: toJson(parsed) });
  return json(await getGameConfig());
});
