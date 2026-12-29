/**
 * Keeps the map readable when zoomed out: places that would overlap on screen fold into the
 * most interesting one, which then says "+3". Pure, so it is unit tested without a map.
 */
export interface Spot {
  id: string;
  x: number;
  y: number;
  priority: number;
}

export function declutter(spots: Spot[], gap = { x: 52, y: 54 }): Map<string, string[]> {
  const kept: { s: Spot; hidden: string[] }[] = [];
  const order = [...spots].sort((a, b) => b.priority - a.priority || (a.id < b.id ? -1 : 1));
  for (const s of order) {
    let host: (typeof kept)[number] | undefined;
    let best = Infinity;
    for (const k of kept) {
      const dx = Math.abs(k.s.x - s.x);
      const dy = Math.abs(k.s.y - s.y);
      if (dx < gap.x && dy < gap.y && dx + dy < best) {
        best = dx + dy;
        host = k;
      }
    }
    if (host) host.hidden.push(s.id);
    else kept.push({ s, hidden: [] });
  }
  return new Map(kept.map((k) => [k.s.id, k.hidden]));
}
