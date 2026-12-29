"use client";
/** Client analytics: batches allow-listed UI events to /api/analytics. Game events are tracked server-side. */
type ClientEvent = { name: "app_opened" | "location_permission_granted" | "location_permission_denied" | "map_impression" | "checkin_started"; businessId?: string; properties?: Record<string, string | number | boolean> };
const queue: ClientEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
const seenImpressions = new Set<string>();

function flush() {
  timer = null;
  if (!queue.length) return;
  const events = queue.splice(0, 50);
  const body = JSON.stringify({ events });
  if (navigator.sendBeacon) navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
  else void fetch("/api/analytics", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true });
}

export function trackClient(e: ClientEvent) {
  if (e.name === "map_impression" && e.businessId) {
    if (seenImpressions.has(e.businessId)) return;
    seenImpressions.add(e.businessId);
  }
  queue.push(e);
  if (!timer) timer = setTimeout(flush, 2500);
}
