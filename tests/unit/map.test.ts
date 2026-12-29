import { validateStyleMin } from "@maplibre/maplibre-gl-style-spec";
import { describe, expect, it } from "vitest";
import { declutter, type Spot } from "@/features/map/declutter";
import { liboMapStyle } from "@/features/map/style";
import { HOME_REGION, inRegion } from "@/services/map/pack";
import { BUSINESSES, CITIES } from "../../prisma/seed-data/content";
import snapshot from "../../prototype/src/data/snapshot.json";

const spot = (id: string, x: number, y: number, priority = 0): Spot => ({ id, x, y, priority });

describe("declutter", () => {
  it("leaves places that do not overlap alone", () => {
    const shown = declutter([spot("a", 0, 0), spot("b", 100, 0), spot("c", 0, 100)]);
    expect([...shown.keys()].sort()).toEqual(["a", "b", "c"]);
    expect([...shown.values()].every((h) => h.length === 0)).toBe(true);
  });

  it("folds overlapping places into the most interesting one", () => {
    const shown = declutter([spot("shop", 10, 10, 1), spot("legend", 20, 14, 140), spot("cafe", 30, 5, 5)]);
    expect([...shown.keys()]).toEqual(["legend"]);
    expect(shown.get("legend")!.sort()).toEqual(["cafe", "shop"]);
  });

  it("folds into the nearest kept place and never loses one", () => {
    const spots = [spot("a", 0, 0, 9), spot("b", 90, 0, 8), spot("near-b", 60, 0, 1)];
    const shown = declutter(spots);
    expect(shown.get("b")).toEqual(["near-b"]);
    expect([...shown].flatMap(([id, hidden]) => [id, ...hidden]).sort()).toEqual(["a", "b", "near-b"]);
  });

  it("gives the same answer whatever order places arrive in", () => {
    const spots = [spot("a", 0, 0, 1), spot("b", 10, 10, 1), spot("c", 200, 0, 1)];
    expect([...declutter(spots)]).toEqual([...declutter([...spots].reverse())]);
  });
});

describe("Camarines Norte map", () => {
  it("covers every demo town and place", () => {
    for (const c of CITIES) for (const p of [c, ...c.neighborhoods]) expect(inRegion(p), p.name).toBe(true);
    for (const b of BUSINESSES) expect(inRegion(b), b.name).toBe(true);
  });
  it("opens in Daet, and knows Manila is somewhere else", () => {
    expect(inRegion(HOME_REGION.center)).toBe(true);
    expect(inRegion({ lat: 14.5995, lng: 120.9842 })).toBe(false);
  });
});

describe("the map's look", () => {
  const style = liboMapStyle();
  it("is a style the map can draw", () => {
    expect(validateStyleMin(style).map((e) => e.message)).toEqual([]);
  });
  it("gives pins their place before any name, so names keep out from under the Kins", () => {
    expect(style.layers.at(-1)!.id).toBe("pins");
  });
});

it("the phone version offers exactly the towns LIBO starts in", () => {
  expect(snapshot.meta.cities.map((c) => c.name).sort()).toEqual(CITIES.map((c) => c.name).sort());
});
