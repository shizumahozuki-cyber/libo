#!/usr/bin/env python3
"""
Turn Overture Maps extracts into LIBO's own map tiles (public/map).

  python scripts/map/build.py <folder with *.ndjson from fetch.py> public/map/camarines-norte

Two PMTiles files come out: `base` (land, water, streets, labels) and `town` (buildings,
only where fetch.py was asked for them). Colours are NOT baked in; they live in
src/features/map/style.ts, so the look can change without rebuilding.

Data: Overture Maps Foundation, built on OpenStreetMap (ODbL). Keep the credit line.
Needs: pip install shapely tippecanoe
"""
import glob, hashlib, json, math, os, subprocess, sys, tempfile
from shapely import make_valid
from shapely.geometry import box, mapping, shape
from shapely.ops import unary_union

src, out = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
CONTEXT = box(121.4, 13.1, 124.3, 15.3)  # coastline only, so the province is not floating in space

read = lambda n: [json.loads(l) for l in open(f"{src}/{n}.ndjson")]
# Spelling mistakes in the public data. Worth fixing at the source too: https://www.openstreetmap.org
TYPOS = {"Magallanes Ilaod Streef": "Magallanes Ilaod Street"}
def name(f):
    n = ((f["properties"].get("names") or {}).get("primary") or "").strip()
    return TYPOS.get(n, n)
PROVINCE = "Camarines Norte"
# Streets and detail stop at the province line; neighbours are drawn as plain, paler land.
province = unary_union([make_valid(shape(f["geometry"])) for f in read("division_area") if f["properties"]["subtype"] == "county" and f["properties"]["class"] == "land" and name(f) == PROVINCE])
DETAIL = province.buffer(0.004)
layers: dict[str, list] = {k: [] for k in ("land", "away", "area", "water", "waterway", "road", "label")}


def add(layer, geom, props, minzoom=None, clip=DETAIL):
    if not geom.is_valid:
        geom = make_valid(geom)
    geom = geom.intersection(clip)
    if geom.is_empty:
        return
    f = {"type": "Feature", "geometry": mapping(geom), "properties": props}
    if minzoom is not None:
        f["tippecanoe"] = {"minzoom": minzoom}
    layers[layer].append(f)


land = read("land")
# "archipelago" shapes are island groups including the sea between them, so they are not dry land.
solid = [make_valid(shape(f["geometry"])).intersection(CONTEXT) for f in land if f["properties"]["subtype"] == "land" and f["properties"].get("class") != "archipelago" and "Polygon" in f["geometry"]["type"]]
coast = unary_union([g for g in solid if not g.is_empty])
add("land", coast, {}, clip=CONTEXT)
add("away", coast.difference(province), {}, clip=CONTEXT)

AREA = {
    "wood": ("wood", 9), "wetland": ("mangrove", 9), "beach": ("beach", 10), "sand": ("beach", 10), "scrub": ("wood", 11), "grassland": ("park", 11),
    "farmland": ("farm", 9), "meadow": ("farm", 10), "farmyard": ("farm", 12), "orchard": ("wood", 11), "aquaculture": ("fishpond", 10),
    "residential": ("town", 9), "commercial": ("town", 12), "retail": ("town", 12), "industrial": ("town", 11),
    "school": ("civic", 13), "college": ("civic", 13), "hospital": ("civic", 13), "clinic": ("civic", 13), "religious": ("civic", 13), "institutional": ("civic", 13),
    "park": ("park", 11), "pitch": ("park", 13), "recreation_ground": ("park", 12), "track": ("park", 13), "grass": ("park", 13), "resort": ("park", 13), "cemetery": ("park", 12),
}
for f in land + read("land_use"):
    k = AREA.get(f["properties"].get("class"))
    if k and "Polygon" in f["geometry"]["type"]:
        add("area", shape(f["geometry"]), {"k": k[0]}, k[1])

for f in read("water"):
    p, g = f["properties"], shape(f["geometry"])
    if p["subtype"] in ("ocean", "physical", "spring") or p.get("class") == "swimming_pool":
        continue
    if "Polygon" in g.geom_type:
        add("water", g, {}, 8 if p["class"] == "river" else 11)
    elif "Line" in g.geom_type:
        k = "river" if p["class"] == "river" else "stream"
        add("waterway", g, {"k": k}, 9 if k == "river" else 12)

ROAD = {"motorway": ("main", 6), "trunk": ("main", 6), "primary": ("main", 8), "secondary": ("mid", 9), "tertiary": ("mid", 10), "residential": ("small", 12), "unclassified": ("small", 12), "living_street": ("small", 12), "service": ("lane", 13), "track": ("path", 13), "path": ("path", 13), "footway": ("path", 13), "pedestrian": ("path", 13), "steps": ("path", 13), "cycleway": ("path", 13), "unknown": ("lane", 13)}
for f in read("segment"):
    p = f["properties"]
    k = ("rail", 10) if p.get("subtype") == "rail" else ROAD.get(p.get("class") or "")
    if k:
        n = name(f)
        add("road", shape(f["geometry"]), {"k": k[0], **({"n": n} if n else {})}, k[1])

seen = set()
for f in read("division"):
    p, n = f["properties"], name(f)
    if p["subtype"] == "locality" and n and n not in seen:
        seen.add(n)
        town = p.get("class") == "town"
        add("label", shape(f["geometry"]), {"k": "town" if town else "village", "n": n, "r": 0 if town else 1}, 8 if town else 11)
for f in land:
    if f["properties"].get("class") in ("island", "archipelago", "islet") and name(f):
        g = shape(f["geometry"])
        if DETAIL.contains(g.representative_point()) and name(f) not in seen:
            seen.add(name(f))
            add("label", g.representative_point(), {"k": "island", "n": name(f), "r": 1}, 9 if f["properties"]["class"] != "islet" else 12)
for l in json.load(open(f"{HERE}/landmarks.json")):
    from shapely.geometry import Point
    add("label", Point(l["lng"], l["lat"]), {"k": "landmark", "n": l["name"], "i": l["icon"], "a": l["side"], "r": 0}, 12)

# Buildings: real footprints. Most have no recorded height, so they get a small, stable, toy-like one from their size.
towns, done = [], set()
for path in glob.glob(f"{src}/building-*.ndjson"):
    for line in open(path):
        f = json.loads(line)
        g = shape(f["geometry"])
        key = hashlib.md5(g.wkb).hexdigest()
        if key in done:
            continue
        done.add(key)
        m2 = g.area * (111_320**2) * math.cos(math.radians(14.1))
        if m2 < 14:
            continue
        wobble = int(key[:4], 16) / 65535
        h = f["properties"].get("height") or 3.2 + min(6.5, math.sqrt(m2) / 4.6) * (0.65 + 0.5 * wobble)
        towns.append({"type": "Feature", "geometry": f["geometry"], "properties": {"h": round(min(h, 22), 1), "t": int(wobble * 3)}})

os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    args = []
    for k, fs in layers.items():
        with open(f"{tmp}/{k}.json", "w") as o:
            o.writelines(json.dumps(f) + "\n" for f in fs)
        args += ["-L", f"{k}:{tmp}/{k}.json"]
    with open(f"{tmp}/building.json", "w") as o:
        o.writelines(json.dumps(f) + "\n" for f in towns)
    common = ["--force", "--quiet", "--no-feature-limit", "--no-tile-size-limit", "--buffer=6", "-n", "LIBO map", "-A", "OpenStreetMap contributors, Overture Maps Foundation"]
    subprocess.run(["tippecanoe", *common, "-o", f"{out}-base.pmtiles", "-Z6", "-z13", "--simplification=5", "--no-tiny-polygon-reduction", "--reorder", "--coalesce", *args], check=True)
    subprocess.run(["tippecanoe", *common, "-o", f"{out}-town.pmtiles", "-Z15", "-z15", "--simplification=3", "-L", f"building:{tmp}/building.json"], check=True)
for d in ("base", "town"):
    print(d, round(os.path.getsize(f"{out}-{d}.pmtiles") / 1e6, 2), "MB")
print({k: len(v) for k, v in layers.items()}, "buildings", len(towns))
