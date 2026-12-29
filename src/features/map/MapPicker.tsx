"use client";
import type * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/ui/icons";
import { useT } from "@/i18n";
import { cn } from "@/lib/cn";
import { createMap } from "./create";

export interface Spot { lat: number; lng: number; street: string | null }

/** The closest named street to the middle of the map, so owners don't have to type their address. */
function streetAtCenter(map: maplibregl.Map): string | null {
  const c = map.project(map.getCenter());
  let best: { name: string; d: number } | null = null;
  for (const f of map.queryRenderedFeatures([[c.x - 80, c.y - 80], [c.x + 80, c.y + 80]], { layers: ["road-main", "road-mid", "road-small", "road-lane"] })) {
    const name = f.properties?.n as string | undefined;
    if (!name) continue;
    const lines = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.type === "MultiLineString" ? f.geometry.coordinates : [];
    for (const line of lines) {
      const px = line.map((p) => map.project(p as [number, number]));
      for (let i = 1; i < px.length; i++) {
        const a = px[i - 1]!;
        const b = px[i]!;
        const len = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
        const k = Math.max(0, Math.min(1, ((c.x - a.x) * (b.x - a.x) + (c.y - a.y) * (b.y - a.y)) / len));
        const d = Math.hypot(a.x + k * (b.x - a.x) - c.x, a.y + k * (b.y - a.y) - c.y);
        if (!best || d < best.d) best = { name, d };
      }
    }
  }
  return best?.name ?? null;
}

/** Move the map under a fixed pin. Easier on a phone than dragging a pin that your thumb is covering. */
export default function MapPicker({ start, jump, icon, color, onPick, onFailed, className }: { start: { lat: number; lng: number }; jump: { lat: number; lng: number; at: number } | null; icon: string; color: string; onPick: (s: Spot) => void; onFailed: () => void; className?: string }) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [moving, setMoving] = useState(false);
  const cb = useRef({ onPick, onFailed });
  useEffect(() => {
    cb.current = { onPick, onFailed };
  });

  useEffect(() => {
    let live = true;
    if (!box.current) return;
    void createMap(box.current, { center: start, zoom: 16.6, pitch: 30, still: () => live }).then((m) => {
      if (!live) return m?.remove();
      if (!m) return cb.current.onFailed();
      map.current = m;
      const tell = () => {
        const c = m.getCenter();
        cb.current.onPick({ lat: c.lat, lng: c.lng, street: streetAtCenter(m) });
      };
      m.on("movestart", () => setMoving(true));
      m.on("moveend", () => {
        setMoving(false);
        tell();
      });
      m.once("idle", tell);
    });
    return () => {
      live = false;
      map.current?.remove();
      map.current = null;
    };
    // Created once; `jump` moves it afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (jump) map.current?.flyTo({ center: [jump.lng, jump.lat], zoom: 16.8, duration: 1100 });
  }, [jump]);

  return (
    <div className={cn("libo-map relative isolate overflow-hidden", className)}>
      <div className="absolute inset-0">{/* MapLibre makes its own container position: relative, so the sizing lives on this wrapper. */}
        <div ref={box} className="size-full" role="application" aria-label={t("Map. Move it until the pin is on your place.")} />
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-10" aria-hidden>
        <span className={cn("absolute -left-2.5 -top-1 h-2 w-5 rounded-full bg-dark/25 transition-transform", moving && "scale-75")} />
        <span className={cn("lm-body lm-shop absolute -left-[22px] -top-[54px] transition-transform duration-200", moving && "-translate-y-3")}>
          <span className="lm-post" />
          <span className="lm-sign" style={{ background: color }}><CategoryIcon name={icon} size={19} strokeWidth={2.4} /></span>
        </span>
      </div>
    </div>
  );
}
