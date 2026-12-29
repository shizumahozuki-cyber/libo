/** Typed fetch wrapper for LIBO's API. Throws ApiError with a friendly message. */
export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public details?: Record<string, unknown>) {
    super(message);
  }
}

export async function api<T>(path: string, init?: { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: init?.method ?? (init?.body || init?.form ? "POST" : "GET"),
      headers: init?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init?.form ?? (init?.body !== undefined ? JSON.stringify(init.body) : undefined),
      credentials: "same-origin",
      signal: init?.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError("NETWORK", "You seem to be offline. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok && !(res.status === 422 && data && "ok" in data)) {
    const err = (data as { error?: { code: string; message: string; details?: Record<string, unknown> } } | null)?.error;
    throw new ApiError(err?.code ?? "INTERNAL", err?.message ?? "Something went wrong on our side. Please try again.", res.status, err?.details);
  }
  return data as T;
}

export const qs = (o: Record<string, string | number | boolean | undefined | null>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== "" && v !== false) p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};
