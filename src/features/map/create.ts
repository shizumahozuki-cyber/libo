import * as maplibregl from "maplibre-gl";
import { HOME_REGION, mapProtocol } from "@/services/map/pack";
import { landmarkImages } from "./landmarks";
import { liboMapStyle } from "./style";

export const PITCH = 46;

/** Labels are drawn with the app's own fonts, so they have to be there before the first draw. */
const fonts = () =>
  Promise.race([Promise.all(['600 24px "Fredoka Variable"', '600 24px "Plus Jakarta Sans Variable"'].map((f) => document.fonts.load(f, "Añ"))), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});

/** LIBO's map, ready to use. Resolves to null where it can't be drawn (no WebGL), so callers can offer something else. */
export async function createMap(container: HTMLElement, o: { center: { lat: number; lng: number }; zoom: number; pitch?: number; still: () => boolean }): Promise<maplibregl.Map | null> {
  await fonts();
  if (!o.still()) return null;
  const [w, s, e, n] = HOME_REGION.bounds;
  let map: maplibregl.Map;
  try {
    maplibregl.addProtocol("pmtiles", mapProtocol().tile);
    map = new maplibregl.Map({
      container,
      style: liboMapStyle(),
      center: [o.center.lng, o.center.lat],
      zoom: o.zoom,
      pitch: o.pitch ?? PITCH,
      maxPitch: 60,
      minZoom: 8.8,
      maxZoom: 18.4,
      maxBounds: [[w - 0.25, s - 0.25], [e + 0.25, n + 0.25]],
      canvasContextAttributes: { antialias: true },
      attributionControl: false,
      fadeDuration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 200,
    });
  } catch {
    return null;
  }
  map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
  map.on("styleimagemissing", (ev) => {
    if (ev.id === "pin") return void map.addImage("pin", { width: 1, height: 1, data: new Uint8Array(4) }); // one see-through dot
    const found = landmarkImages().find((x) => x.id === ev.id);
    if (!found) return;
    const img = new Image(104, 104);
    img.onload = () => o.still() && !map.hasImage(found.id) && map.addImage(found.id, img, { pixelRatio: 2 });
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(found.svg)}`;
  });
  return map;
}
