import { handle } from "./backend";

/**
 * Drop-in replacement for src/lib/api.ts. Instead of calling the LIBO server it runs the
 * request against the on-device demo backend (src/mock/backend.ts).
 */
export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public details?: Record<string, unknown>) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal }): Promise<T> {
  const method = init?.method ?? (init?.body || init?.form ? "POST" : "GET");
  await new Promise((r) => setTimeout(r, 180 + Math.random() * 180)); // feel like a network
  const url = new URL(path, "http://libo.local");
  const res = await handle(method, url.pathname, url.searchParams, init?.body, init?.form);
  if (res.status >= 400 && !(res.status === 422 && res.body && typeof res.body === "object" && "ok" in res.body)) {
    const e = (res.body as { error?: { code: string; message: string } }).error;
    throw new ApiError(e?.code ?? "INTERNAL", e?.message ?? "Something went wrong on our side. Please try again.", res.status);
  }
  return res.body as T;
}

export const qs = (o: Record<string, string | number | boolean | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== "" && v !== false) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
