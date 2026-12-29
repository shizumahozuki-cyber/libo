import "server-only";
import { Errors } from "./errors";

/**
 * Fixed-window rate limiter.
 * INTEGRATION REQUIRED: this in-memory store is per-process. Use Redis (REDIS_URL)
 * when running more than one instance.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 50_000) for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    return { ok: true, remaining: limit - 1 };
  }
  b.count++;
  return { ok: b.count <= limit, remaining: Math.max(0, limit - b.count) };
}

export function enforceRateLimit(key: string, limit: number, windowMs: number) {
  if (!rateLimit(key, limit, windowMs).ok) throw Errors.rateLimited();
}

export function resetRateLimits() {
  buckets.clear();
}
