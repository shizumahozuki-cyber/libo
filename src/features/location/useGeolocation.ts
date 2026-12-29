"use client";
import { useCallback, useEffect } from "react";
import { trackClient } from "@/lib/analytics-client";
import { DEFAULT_CENTER, useLocationStore, type Position } from "./store";

/**
 * Foreground-only location. We never track in the background: watching stops
 * when the component using `watch` unmounts or the tab is hidden.
 */
export function useGeolocation({ watch = false }: { watch?: boolean } = {}) {
  const { permission, position, manual, simulated, setPermission, setPosition } = useLocationStore();

  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setPermission("unsupported");
      return;
    }
    navigator.permissions
      ?.query({ name: "geolocation" as PermissionName })
      .then((s) => {
        setPermission(s.state as "granted" | "denied" | "prompt");
        s.onchange = () => setPermission(s.state as "granted" | "denied" | "prompt");
      })
      .catch(() => setPermission("prompt"));
  }, [setPermission]);

  const onPos = useCallback(
    (p: GeolocationPosition) => setPosition({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy, at: p.timestamp }),
    [setPosition],
  );

  const request = useCallback(
    () =>
      new Promise<Position | null>((resolve) => {
        if (!("geolocation" in navigator)) return resolve(null);
        navigator.geolocation.getCurrentPosition(
          (p) => {
            onPos(p);
            setPermission("granted");
            trackClient({ name: "location_permission_granted" });
            resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracyM: p.coords.accuracy, at: p.timestamp });
          },
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              setPermission("denied");
              trackClient({ name: "location_permission_denied" });
            }
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 12_000, maximumAge: 15_000 },
        );
      }),
    [onPos, setPermission],
  );

  // Already-granted permission: take one foreground fix so every screen has an origin (no prompt is shown).
  useEffect(() => {
    if (permission !== "granted" || position || simulated) return;
    navigator.geolocation.getCurrentPosition(onPos, () => {}, { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 });
  }, [permission, position, simulated, onPos]);

  useEffect(() => {
    if (!watch || permission !== "granted" || simulated) return;
    let id: number | null = null;
    const start = () => {
      if (id === null) id = navigator.geolocation.watchPosition(onPos, () => {}, { enableHighAccuracy: true, maximumAge: 10_000 });
    };
    const stop = () => {
      if (id !== null) navigator.geolocation.clearWatch(id);
      id = null;
    };
    const vis = () => (document.hidden ? stop() : start());
    start();
    document.addEventListener("visibilitychange", vis);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [watch, permission, simulated, onPos]);

  const effective: Position | null = simulated ? { lat: simulated.lat, lng: simulated.lng, accuracyM: 12, at: Date.now(), simulated: true } : position;
  const origin = effective ?? (manual ? { ...manual, accuracyM: 0, at: 0 } : null);
  return { permission, position: effective, origin, center: origin ?? DEFAULT_CENTER, request, manual, simulated };
}
