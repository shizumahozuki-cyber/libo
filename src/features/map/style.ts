import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";
import { mapColor as c } from "@/theme/tokens";
import { HOME_REGION, type MapRegion } from "@/services/map/pack";

/** The web fonts the rest of the app uses; the first name only tells the map which weight to draw. */
export const MAP_FONTS = { display: ["Fredoka SemiBold", "Fredoka Variable", "Fredoka"], text: ["Plus Jakarta Sans SemiBold", "Plus Jakarta Sans Variable", "Plus Jakarta Sans"] };

type Stops = [number, number][];
/** Exponential growth with zoom, so streets keep their weight while zooming. */
const grow = (stops: Stops): ExpressionSpecification => ["interpolate", ["exponential", 1.6], ["zoom"], ...stops.flat()] as ExpressionSpecification;
const fade = (stops: Stops): ExpressionSpecification => ["interpolate", ["linear"], ["zoom"], ...stops.flat()] as ExpressionSpecification;

/** Where a landmark's name may go around its picture, best side first. A side taken by a pin is skipped. */
const SIDES = { left: ["left", [1.7, -1.1]], right: ["right", [-1.6, -1.1]], top: ["top", [0, 0.2]], bottom: ["bottom", [0, -3.6]] };
const around = (...order: (keyof typeof SIDES)[]) => ["literal", order.flatMap((s) => SIDES[s])] as unknown as ExpressionSpecification;

const area = (k: string, color: string): LayerSpecification => ({ id: `area-${k}`, type: "fill", source: "base", "source-layer": "area", filter: ["==", ["get", "k"], k], paint: { "fill-color": color, "fill-antialias": true } });

function road(k: string, color: string, edge: string, width: Stops, minzoom: number): { edge: LayerSpecification; fill: LayerSpecification } {
  const base = { type: "line" as const, source: "base", "source-layer": "road", minzoom, filter: ["==", ["get", "k"], k] as ExpressionSpecification, layout: { "line-cap": "round" as const, "line-join": "round" as const } };
  return {
    edge: { ...base, id: `road-${k}-edge`, paint: { "line-color": edge, "line-width": grow(width.map(([z, w]) => [z, w + (z >= 15 ? 3 : 1.4)])) } },
    fill: { ...base, id: `road-${k}`, paint: { "line-color": color, "line-width": grow(width) } },
  };
}

export function liboMapStyle(region: MapRegion = HOME_REGION): StyleSpecification {
  const small = road("small", c.roadSmall, c.roadSmallEdge, [[12, 0.4], [14, 2], [16, 8], [18, 26]], 12.5);
  const lane = road("lane", c.roadSmall, c.roadSmallEdge, [[14, 0.8], [16, 4.5], [18, 15]], 14);
  const mid = road("mid", c.roadMid, c.roadMidEdge, [[9, 0.5], [12, 1.6], [14, 4], [16, 12], [18, 34]], 9);
  const main = road("main", c.roadMain, c.roadMainEdge, [[7, 0.8], [10, 1.8], [12, 3], [14, 6], [16, 16], [18, 42]], 7);
  const roadNames = (kinds: string[], minzoom: number, size: Stops): LayerSpecification => ({
    id: `names-${kinds[0]}`, type: "symbol", source: "base", "source-layer": "road", minzoom,
    filter: ["all", ["in", ["get", "k"], ["literal", kinds]], ["has", "n"]],
    layout: { "symbol-placement": "line", "text-field": ["get", "n"], "text-font": MAP_FONTS.text, "text-size": fade(size), "text-letter-spacing": 0.01, "symbol-spacing": 320, "text-max-angle": 32, "text-padding": 6 },
    paint: { "text-color": c.labelSoft, "text-halo-color": c.halo, "text-halo-width": 1.6 },
  });

  return {
    version: 8,
    name: "LIBO",
    // No `glyphs`: labels are drawn with the app's own web fonts.
    sources: {
      base: { type: "vector", url: `pmtiles://${region.id}-base`, attribution: region.attribution },
      town: { type: "vector", url: `pmtiles://${region.id}-town` },
      pins: { type: "geojson", data: { type: "FeatureCollection", features: [] } }, // where LiboMap says pins stand
    },
    light: { anchor: "map", position: [1.3, 205, 42], color: "#fff4e0", intensity: 0.32 },
    layers: [
      { id: "sea", type: "background", paint: { "background-color": c.sea } },
      { id: "shallows", type: "line", source: "base", "source-layer": "land", layout: { "line-join": "round" }, paint: { "line-color": c.shallows, "line-width": grow([[7, 6], [12, 22], [16, 60]]), "line-blur": grow([[7, 4], [12, 16], [16, 44]]) } },
      { id: "land", type: "fill", source: "base", "source-layer": "land", paint: { "fill-color": c.land } },
      { id: "away", type: "fill", source: "base", "source-layer": "away", paint: { "fill-color": c.away } },
      area("farm", c.farm), area("wood", c.wood), area("mangrove", c.mangrove), area("town", c.town), area("fishpond", c.fishpond), area("beach", c.beach), area("civic", c.civic), area("park", c.park),
      { id: "waterway", type: "line", source: "base", "source-layer": "waterway", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": c.water, "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 9, ["match", ["get", "k"], "river", 0.7, 0.3], 14, ["match", ["get", "k"], "river", 3, 1.4], 18, ["match", ["get", "k"], "river", 16, 7]] } },
      { id: "water", type: "fill", source: "base", "source-layer": "water", paint: { "fill-color": c.water } },
      { id: "path", type: "line", source: "base", "source-layer": "road", minzoom: 14.5, filter: ["==", ["get", "k"], "path"], layout: { "line-cap": "round" }, paint: { "line-color": c.path, "line-width": grow([[14, 0.8], [18, 4]]), "line-dasharray": [1, 2] } },
      { id: "rail", type: "line", source: "base", "source-layer": "road", minzoom: 10, filter: ["==", ["get", "k"], "rail"], paint: { "line-color": c.path, "line-width": grow([[10, 0.8], [18, 5]]), "line-dasharray": [2, 1.4] } },
      lane.edge, small.edge, mid.edge, main.edge, lane.fill, small.fill, mid.fill, main.fill,
      {
        id: "buildings", type: "fill-extrusion", source: "town", "source-layer": "building", minzoom: 15,
        paint: {
          "fill-extrusion-color": ["match", ["get", "t"], 0, c.buildings[0], 1, c.buildings[1], c.buildings[2]],
          "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 15, 0, 15.5, ["get", "h"]],
          "fill-extrusion-vertical-gradient": true,
          "fill-extrusion-opacity": fade([[15, 0], [15.3, 0.96]]),
        },
      },
      roadNames(["small", "lane"], 16, [[16, 10.5], [18, 13]]),
      roadNames(["main", "mid"], 14, [[14, 11], [18, 14.5]]),
      {
        id: "villages", type: "symbol", source: "base", "source-layer": "label", minzoom: 12.5, maxzoom: 16.5, filter: ["==", ["get", "k"], "village"],
        layout: { "text-field": ["get", "n"], "text-font": MAP_FONTS.text, "text-size": fade([[12, 10.5], [16, 13]]), "text-max-width": 7, "text-padding": 10 },
        paint: { "text-color": c.labelSoft, "text-halo-color": c.halo, "text-halo-width": 1.5 },
      },
      {
        id: "islands", type: "symbol", source: "base", "source-layer": "label", minzoom: 9.5, filter: ["==", ["get", "k"], "island"],
        layout: { "text-field": ["get", "n"], "text-font": MAP_FONTS.text, "text-size": fade([[9, 10.5], [14, 13]]), "text-max-width": 7 },
        paint: { "text-color": c.labelSea, "text-halo-color": c.halo, "text-halo-width": 1.4 },
      },
      {
        id: "landmarks", type: "symbol", source: "base", "source-layer": "label", minzoom: 14, filter: ["==", ["get", "k"], "landmark"],
        layout: { "icon-image": ["concat", "landmark-", ["get", "i"]], "icon-size": fade([[14, 0.62], [17, 1]]), "icon-anchor": "bottom", "icon-allow-overlap": true, "text-field": ["step", ["zoom"], "", 15, ["get", "n"]], "text-font": MAP_FONTS.display, "text-size": fade([[15, 11.5], [18, 14]]), "text-variable-anchor-offset": ["match", ["get", "a"], "left", around("left", "right", "top", "bottom"), "right", around("right", "left", "top", "bottom"), around("top", "left", "right", "bottom")], "text-justify": "auto", "text-max-width": 8, "text-optional": true, "text-padding": 4 },
        paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 1.8 },
      },
      {
        id: "towns", type: "symbol", source: "base", "source-layer": "label", minzoom: 7, maxzoom: 14.6, filter: ["==", ["get", "k"], "town"],
        layout: { "text-field": ["get", "n"], "text-font": MAP_FONTS.display, "text-size": fade([[8, 12], [11, 17], [14, 24]]), "text-padding": 4, "text-variable-anchor-offset": ["center", [0, 0], "top", [0, 0.7], "left", [2.2, -1], "right", [-2.2, -1], "bottom", [0, -4]] },
        paint: { "text-color": c.label, "text-halo-color": c.halo, "text-halo-width": 2.2 },
      },
      // Nothing to see here: these two keep the room where a pin and its name stand, so no other name ends up behind
      // a Kin. The pins themselves are ordinary elements on top of the map. The last layers choose their place first.
      { id: "pin-names", type: "symbol", source: "pins", minzoom: 16, layout: { "icon-image": "pin", "icon-allow-overlap": true, "icon-padding": [0, 58, 26, 58] } },
      { id: "pins", type: "symbol", source: "pins", layout: { "icon-image": "pin", "icon-allow-overlap": true, "icon-padding": ["case", ["get", "kin"], ["literal", [80, 42, 3, 42]], ["literal", [60, 28, 3, 28]]] } },
    ],
  };
}
