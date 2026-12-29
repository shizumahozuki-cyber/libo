import { PMTiles, Protocol, type Source } from "pmtiles";

/**
 * LIBO draws its own map from small tile packs in /public/map (built by scripts/map).
 * A whole province is under 2 MB, so each pack is downloaded once and read from memory:
 * no map service, no API key, no per-view cost, and it keeps working without signal.
 *
 * Adding a province: run scripts/map for its area and add an entry to REGIONS.
 */
export interface MapRegion {
  id: string;
  name: string;
  /** west, south, east, north */
  bounds: [number, number, number, number];
  center: { lat: number; lng: number };
  attribution: string;
}

export const REGIONS: MapRegion[] = [
  {
    id: "camarines-norte",
    name: "Camarines Norte",
    bounds: [122.28, 13.88, 123.2, 14.62],
    center: { lat: 14.1135, lng: 122.9556 },
    attribution: '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a> · <a href="https://overturemaps.org" target="_blank" rel="noreferrer">Overture Maps</a>',
  },
];

export const HOME_REGION = REGIONS[0]!;
export const inRegion = (p: { lat: number; lng: number }, r: MapRegion = HOME_REGION) => p.lng >= r.bounds[0] && p.lng <= r.bounds[2] && p.lat >= r.bounds[1] && p.lat <= r.bounds[3];

class PackSource implements Source {
  private file?: Promise<ArrayBuffer>;
  constructor(private key: string, private url: string) {}
  getKey() {
    return this.key;
  }
  async getBytes(offset: number, length: number) {
    this.file ??= fetch(this.url).then((r) => {
      if (!r.ok) throw new Error(`Map pack ${this.key}: ${r.status}`);
      return r.arrayBuffer();
    });
    try {
      return { data: (await this.file).slice(offset, offset + length) };
    } catch (e) {
      this.file = undefined; // let the next tile request retry the download
      throw e;
    }
  }
}

let protocol: Protocol | undefined;
/** Registers `pmtiles://<region>-base` and `pmtiles://<region>-town` once per page. */
export function mapProtocol(): Protocol {
  if (protocol) return protocol;
  protocol = new Protocol();
  for (const r of REGIONS) for (const part of ["base", "town"]) protocol.add(new PMTiles(new PackSource(`${r.id}-${part}`, `/map/${r.id}-${part}.pmtiles`)));
  return protocol;
}
