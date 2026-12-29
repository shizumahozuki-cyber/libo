import "server-only";
import { DEFAULT_GAME_CONFIG, gameConfigSchema, type GameConfig, type GameConfigKey } from "@/lib/game/config";
import { db } from "../db";

let cache: { value: GameConfig; at: number } | null = null;
const TTL_MS = 30_000;

/** Effective game config = defaults overlaid with admin overrides from GameConfig. */
export async function getGameConfig(): Promise<GameConfig> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.value;
  const rows = await db.gameConfig.findMany();
  const merged: Record<string, unknown> = { ...DEFAULT_GAME_CONFIG };
  for (const row of rows) {
    const key = row.key as GameConfigKey;
    if (key in DEFAULT_GAME_CONFIG) merged[key] = { ...DEFAULT_GAME_CONFIG[key], ...(row.value as object) };
  }
  const parsed = gameConfigSchema.safeParse(merged);
  const value = parsed.success ? parsed.data : DEFAULT_GAME_CONFIG;
  if (!parsed.success) console.error("[config] invalid GameConfig override; using defaults", parsed.error.flatten());
  cache = { value, at: Date.now() };
  return value;
}

export async function setGameConfig<K extends GameConfigKey>(key: K, value: GameConfig[K], actorId: string) {
  const shape = gameConfigSchema.shape[key];
  const parsed = shape.parse(value);
  await db.gameConfig.upsert({ where: { key }, create: { key, value: parsed, updatedBy: actorId }, update: { value: parsed, updatedBy: actorId } });
  cache = null;
}

export function invalidateGameConfig() {
  cache = null;
}
