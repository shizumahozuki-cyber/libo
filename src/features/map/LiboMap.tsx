"use client";
import { MapContainer, Marker, TileLayer, Circle, useMap, useMapEvents } from "react-leaflet";
import { useEffect, useMemo, useState } from "react";
import type { Map as LeafletMap } from "leaflet";
import { getMapProvider } from "@/services/map/provider";
import type { BusinessSummaryDTO } from "@/types/dto";
import { iconFor, userIcon } from "./markers";
import { trackClient } from "@/lib/analytics-client";

export interface LiboMapProps {
  center: { lat: number; lng: number };
  zoom?: number;
  places: BusinessSummaryDTO[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  user: { lat: number; lng: number; accuracyM: number } | null;
  onMoveEnd?: (c: { lat: number; lng: number; zoom: number; radiusM: number }) => void;
  onReady?: (map: LeafletMap) => void;
  onTilesFailed?: () => void;
}

function Events({ onMoveEnd, onSelect, onReady }: Pick<LiboMapProps, "onMoveEnd" | "onSelect" | "onReady">) {
  const map = useMap();
  const emit = () => {
    const c = map.getCenter();
    const b = map.getBounds();
    onMoveEnd?.({ lat: c.lat, lng: c.lng, zoom: map.getZoom(), radiusM: Math.min(50_000, Math.max(800, c.distanceTo(b.getNorthEast()))) });
  };
  useEffect(() => {
    onReady?.(map);
    emit(); // sync the data query with the map's real initial viewport
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  useMapEvents({ moveend: emit, click: () => onSelect(null) });
  return null;
}

/** Provider-agnostic LIBO map. Only this file knows about Leaflet. */
export default function LiboMap({ center, zoom = 14, places, selectedId, onSelect, user, onMoveEnd, onReady, onTilesFailed }: LiboMapProps) {
  const provider = useMemo(getMapProvider, []);
  const [failures, setFailures] = useState(0);
  useEffect(() => {
    if (failures === 6) onTilesFailed?.();
  }, [failures, onTilesFailed]);
  useEffect(() => {
    for (const p of places) trackClient({ name: "map_impression", businessId: p.id });
  }, [places]);

  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} zoomControl={false} className="libo-map size-full" attributionControl>
      <TileLayer url={provider.tileUrl} attribution={provider.attribution} maxZoom={provider.maxZoom} subdomains={provider.subdomains} eventHandlers={{ tileerror: () => setFailures((f) => f + 1) }} />
      <Events onMoveEnd={onMoveEnd} onSelect={onSelect} onReady={onReady} />
      {user && (
        <>
          <Circle center={[user.lat, user.lng]} radius={Math.min(user.accuracyM, 200)} pathOptions={{ color: "#8B6CFF", weight: 1, fillOpacity: 0.08 }} />
          <Marker position={[user.lat, user.lng]} icon={userIcon()} interactive={false} keyboard={false} />
        </>
      )}
      {places.map((p) => (
        <Marker
          key={p.id}
          position={[p.lat, p.lng]}
          icon={iconFor(p, p.id === selectedId)}
          zIndexOffset={p.id === selectedId ? 1000 : p.kin ? 200 : 0}
          title={p.name}
          alt={`${p.name}, ${p.category.name}`}
          eventHandlers={{ click: () => onSelect(p.id) }}
        />
      ))}
    </MapContainer>
  );
}
