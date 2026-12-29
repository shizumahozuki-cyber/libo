/**
 * Map provider abstraction. UI talks to `LiboMap` with LIBO concepts (markers,
 * center, zoom); providers supply tiles/styles. Swap providers via env without
 * touching feature code.
 *
 * INTEGRATION REQUIRED (production): a commercial tile provider (MapTiler, Mapbox,
 * Stadia) with an API key — public OSM/CARTO tiles are for development only.
 */
export interface MapProviderConfig {
  id: string;
  tileUrl: string;
  attribution: string;
  maxZoom: number;
  subdomains: string;
}

const PROVIDERS: Record<string, () => MapProviderConfig> = {
  "leaflet-raster": () => ({
    id: "leaflet-raster",
    tileUrl: process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
    attribution: process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || "&copy; OpenStreetMap contributors &copy; CARTO",
    maxZoom: 19,
    subdomains: "abcd",
  }),
};

export function getMapProvider(): MapProviderConfig {
  const id = process.env.NEXT_PUBLIC_MAP_PROVIDER || "leaflet-raster";
  return (PROVIDERS[id] ?? PROVIDERS["leaflet-raster"]!)();
}
