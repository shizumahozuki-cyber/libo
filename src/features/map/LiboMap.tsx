"use client";
import * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { BusinessSummaryDTO } from "@/types/dto";
import { trackClient } from "@/lib/analytics-client";
import { createMap, PITCH } from "./create";
import { declutter } from "./declutter";
import { markerElement, markerKey, markerPriority, userElement } from "./markers";

type LatLng = { lat: number; lng: number };
/** The little the rest of the app needs from a map. Only this file knows about MapLibre. */
export interface MapHandle {
  jumpTo: (p: LatLng, zoom?: number) => void;
  flyTo: (p: LatLng, zoom?: number) => void;
}

export interface LiboMapProps {
  center: LatLng;
  zoom?: number;
  places: BusinessSummaryDTO[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  user: (LatLng & { accuracyM: number }) | null;
  onMoveEnd?: (c: { lat: number; lng: number; zoom: number; radiusM: number }) => void;
  onReady?: (map: MapHandle) => void;
  /** The map could not be drawn (no WebGL, or its file failed to load). Places still work. */
  onTilesFailed?: () => void;
}

export default function LiboMap({ center, zoom = 15.2, places, selectedId, onSelect, user, onMoveEnd, onReady, onTilesFailed }: LiboMapProps) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<maplibregl.Map | null>(null);
  const pins = useRef(new Map<string, { key: string; marker: maplibregl.Marker; place: BusinessSummaryDTO }>());
  // Latest callbacks without rebuilding the map when a parent re-renders.
  const cb = useRef({ onSelect, onMoveEnd, onReady, onTilesFailed });
  useEffect(() => {
    cb.current = { onSelect, onMoveEnd, onReady, onTilesFailed };
  });

  useEffect(() => {
    let live = true;
    let m: maplibregl.Map | null = null;
    const pinsNow = pins.current;
    if (!box.current) return;
    void createMap(box.current, { center, zoom, still: () => live }).then((made) => {
      if (!live) return made?.remove();
      if (!made) return cb.current.onTilesFailed?.();
      m = made;
      const it = made;
      it.on("error", (ev) => /Map pack/.test(ev.error?.message ?? "") && cb.current.onTilesFailed?.());
      it.on("click", () => cb.current.onSelect(null));
      const emit = () => {
        const c = it.getCenter();
        const far = it.getBounds().getNorthEast();
        cb.current.onMoveEnd?.({ lat: c.lat, lng: c.lng, zoom: it.getZoom(), radiusM: Math.min(50_000, Math.max(800, c.distanceTo(far))) });
      };
      it.on("moveend", emit);
      emit(); // sync the data query with the map's real first view
      const move = (p: LatLng, z?: number) => ({ center: [p.lng, p.lat] as [number, number], zoom: z ?? Math.max(it.getZoom(), 15.4), pitch: PITCH });
      cb.current.onReady?.({
        jumpTo: (p, z) => it.jumpTo(move(p, z)),
        flyTo: (p, z) => it.flyTo({ ...move(p, z), duration: 1400, essential: false }),
      });
      setMap(it);
    });
    return () => {
      live = false;
      pinsNow.clear();
      m?.remove();
      setMap(null);
    };
    // The map is created once; later changes to centre and zoom go through the handle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const p of places) trackClient({ name: "map_impression", businessId: p.id });
  }, [places]);

  // Places → markers: add, replace or remove only what changed.
  useEffect(() => {
    if (!map) return;
    const next = new Set(places.map((p) => p.id));
    for (const [id, pin] of pins.current) {
      if (next.has(id)) continue;
      pin.marker.remove();
      pins.current.delete(id);
    }
    for (const p of places) {
      const key = markerKey(p);
      const old = pins.current.get(p.id);
      if (old?.key === key) {
        old.place = p;
        continue;
      }
      old?.marker.remove();
      const el = markerElement(p);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation(); // a tap on a Kin is not a tap on the map behind it
        const folded = (el.dataset.folded ?? "").split(",").filter(Boolean).map((id) => pins.current.get(id)?.place).filter((x): x is BusinessSummaryDTO => Boolean(x));
        if (!folded.length || map.getZoom() > 17) return cb.current.onSelect(p.id);
        const b = new maplibregl.LngLatBounds();
        for (const q of [p, ...folded]) b.extend([q.lng, q.lat]);
        map.fitBounds(b, { padding: { top: 190, bottom: 210, left: 60, right: 60 }, maxZoom: 17.2, pitch: PITCH, duration: 900 });
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
      pins.current.set(p.id, { key, marker, place: p });
    }
  }, [map, places]);

  // Fold overlapping markers together, stack nearer ones in front, and keep the names on the map clear of them.
  useEffect(() => {
    if (!map) return;
    let standing = "";
    const arrange = () => {
      const spots = [...pins.current.values()].map(({ place }) => {
        const at = map.project([place.lng, place.lat]);
        return { id: place.id, x: at.x, y: at.y, priority: place.id === selectedId ? 1e6 : markerPriority(place) };
      });
      const shown = declutter(spots);
      for (const s of spots) {
        const el = pins.current.get(s.id)!.marker.getElement();
        const folded = shown.get(s.id);
        el.classList.toggle("lm-away", !folded);
        el.classList.toggle("lm-on", s.id === selectedId);
        el.tabIndex = folded ? 0 : -1;
        el.style.zIndex = String(s.id === selectedId ? 9999 : Math.max(1, Math.round(s.y)));
        el.dataset.folded = folded?.join(",") ?? "";
        const more = el.querySelector<HTMLElement>(".lm-more");
        if (more) {
          more.hidden = !folded?.length;
          more.textContent = folded?.length ? `+${folded.length}` : "";
        }
      }
      map.getContainer().classList.toggle("lm-names", map.getZoom() >= 16);
      const now = [...shown.keys()].sort().join();
      const room = map.getSource<maplibregl.GeoJSONSource>("pins"); // not there until the map has loaded
      if (room && now !== standing) {
        standing = now;
        room.setData({ type: "FeatureCollection", features: [...shown.keys()].map((id) => { const { lng, lat, kin } = pins.current.get(id)!.place; return { type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: { kin: Boolean(kin) } }; }) });
      }
    };
    arrange();
    map.on("load", arrange);
    map.on("moveend", arrange);
    map.on("zoom", arrange);
    return () => {
      map.off("load", arrange);
      map.off("moveend", arrange);
      map.off("zoom", arrange);
    };
  }, [map, places, selectedId]);

  // Bring the chosen place up into the space above its panel.
  useEffect(() => {
    const pin = selectedId ? pins.current.get(selectedId) : null;
    if (!map || !pin) return;
    map.easeTo({ center: [pin.place.lng, pin.place.lat], offset: [0, -map.getContainer().clientHeight * 0.2], duration: 520 });
  }, [map, selectedId]);

  // The explorer.
  const lat = user?.lat;
  const lng = user?.lng;
  useEffect(() => {
    if (!map || lat === undefined || lng === undefined) return;
    const me = new maplibregl.Marker({ element: userElement() }).setLngLat([lng, lat]).addTo(map);
    return () => void me.remove();
  }, [map, lat, lng]);

  return <div ref={box} className="libo-map size-full" />;
}
