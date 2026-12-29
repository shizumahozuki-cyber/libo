#!/usr/bin/env python3
"""
Download just one province's slice of Overture's free, public map data.

  python scripts/map/fetch.py <output folder> <west,south,east,north> [Town:west,south,east,north ...]

Streets, water, land and names are read for the whole box; buildings only for the towns
you list, since a province has hundreds of thousands. Reads the parquet files over plain
HTTPS from Overture's public bucket and skips every part outside the box, so a province
takes well under a minute. Camarines Norte was made with:

  python scripts/map/fetch.py /tmp/cn 122.28,13.88,123.20,14.62 \\
    Daet:122.940,14.098,122.972,14.126 Bagasbas:122.968,14.126,122.990,14.146 Mercedes:122.998,14.098,123.020,14.116 \\
    Vinzons:122.896,14.164,122.918,14.186 Labo:122.816,14.143,122.842,14.166 Paracale:122.776,14.268,122.800,14.290 \\
    Talisay:122.914,14.127,122.934,14.143

Needs: pip install pyarrow shapely. Newest release name: https://docs.overturemaps.org/release/latest/
"""
import concurrent.futures as cf
import json, os, sys

import pyarrow.compute as pc
import pyarrow.fs as pafs
import pyarrow.parquet as pq
from shapely import from_wkb
from shapely.geometry import mapping

RELEASE = os.environ.get("OVERTURE_RELEASE", "2026-12-16.0")
ROOT = f"overturemaps-us-west-2/release/{RELEASE}"
fs = pafs.S3FileSystem(
    anonymous=True, region="us-west-2", proxy_options=os.environ.get("HTTPS_PROXY"), tls_ca_file_path=os.environ.get("SSL_CERT_FILE"),
)
LAYERS = {
    "segment": ("transportation", ["subtype", "class", "names"]),
    "water": ("base", ["subtype", "class", "names"]),
    "land": ("base", ["subtype", "class", "names"]),
    "land_use": ("base", ["subtype", "class", "names"]),
    "division": ("divisions", ["subtype", "class", "names"]),
    "division_area": ("divisions", ["subtype", "class", "names"]),
    "building": ("buildings", ["height"]),
}


def touches(lo_x, hi_x, lo_y, hi_y, b):
    return lo_x <= b[2] and hi_x >= b[0] and lo_y <= b[3] and hi_y >= b[1]


def wanted(path, boxes):
    """Row groups whose bounds touch any box, from the file's footer alone."""
    md = pq.read_metadata(path, filesystem=fs)
    col = {md.schema.column(i).path: i for i in range(md.num_columns)}
    for g in range(md.num_row_groups):
        s = [md.row_group(g).column(col[f"bbox.{k}"]).statistics for k in ("xmin", "xmax", "ymin", "ymax")]
        if any(x is None or not x.has_min_max for x in s) or any(touches(s[0].min, s[1].max, s[2].min, s[3].max, b) for b in boxes):
            yield path, g


def read(job, columns, boxes):
    path, group = job
    pf = pq.ParquetFile(fs.open_input_file(path))
    table = pf.read_row_group(group, columns=["geometry", "bbox", *[c for c in columns if c in pf.schema_arrow.names]], use_threads=False)
    bb = table["bbox"].combine_chunks()
    edge = lambda k: pc.struct_field(bb, k)
    for i, (x0, y0, x1, y1) in enumerate(boxes):
        hit = pc.and_(pc.and_(pc.less_equal(edge("xmin"), x1), pc.greater_equal(edge("xmax"), x0)), pc.and_(pc.less_equal(edge("ymin"), y1), pc.greater_equal(edge("ymax"), y0)))
        for row in table.filter(hit).drop_columns(["bbox"]).to_pylist():
            yield i, row


def fetch(layer, outputs):
    """outputs: list of (file, box). One pass over the layer's files fills them all."""
    theme, columns = LAYERS[layer]
    boxes = [b for _, b in outputs]
    files = [f.path for f in fs.get_file_info(pafs.FileSelector(f"{ROOT}/theme={theme}/type={layer}/")) if f.path.endswith(".parquet")]
    with cf.ThreadPoolExecutor(16) as pool:
        jobs = [j for found in pool.map(lambda p: list(wanted(p, boxes)), files) for j in found]
    handles, count = [open(path, "w") for path, _ in outputs], 0
    for job in jobs:  # one at a time: building files are big, and memory matters more than speed here
        for i, row in read(job, columns, boxes):
            geometry = mapping(from_wkb(row.pop("geometry")))
            handles[i].write(json.dumps({"type": "Feature", "geometry": geometry, "properties": {k: v for k, v in row.items() if v is not None}}) + "\n")
            count += 1
    for h in handles:
        h.close()
    print(f"{layer}: {count} features", flush=True)


if __name__ == "__main__":
    out, province, *towns = sys.argv[1:]
    os.makedirs(out, exist_ok=True)
    box = lambda s: [float(v) for v in s.split(",")]
    for layer in LAYERS:
        if layer != "building":
            fetch(layer, [(f"{out}/{layer}.ndjson", box(province))])
    if towns:
        fetch("building", [(f"{out}/building-{t.split(':')[0]}.ndjson", box(t.split(":")[1])) for t in towns])
