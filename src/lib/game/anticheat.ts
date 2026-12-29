import type { CheckinConfig } from "./config";
import { haversineM, type LatLng } from "./geo";

/**
 * Pure check-in validation. The service gathers facts from the database and
 * this function decides. Nothing here trusts client-computed values: distance is
 * computed server-side from raw coordinates, time comes from the server clock.
 */

export interface GeofenceTarget extends LatLng {
  id: string;
  radiusM: number;
}

export interface CheckinFacts {
  now: Date;
  position: (LatLng & { accuracyM: number }) | null;
  /** client capture time for offline-queued check-ins */
  clientCapturedAt: Date | null;
  qrValid: boolean | null; // null = no code supplied
  locations: GeofenceTarget[];
  /** most recent VERIFIED check-in by this user at this business */
  lastHereAt: Date | null;
  /** XP-earning check-ins by this user at this business today (local day) */
  rewardedHereToday: number;
  /** most recent VERIFIED check-in anywhere with coordinates */
  lastAnywhere: { at: Date; lat: number; lng: number } | null;
}

export type CheckinDecision =
  | {
      ok: true;
      method: "GPS" | "QR" | "GPS_QR";
      locationId: string | null;
      distanceM: number | null;
      xpEligible: boolean;
      flags: string[];
    }
  | {
      ok: false;
      status: "REJECTED" | "FLAGGED";
      code: CheckinRejectCode;
      message: string;
      flags: string[];
      distanceM: number | null;
    };

export type CheckinRejectCode =
  | "NO_PROOF"
  | "LOW_ACCURACY"
  | "TOO_FAR"
  | "INVALID_CODE"
  | "COOLDOWN"
  | "IMPOSSIBLE_TRAVEL"
  | "SUSPICIOUS_GPS"
  | "STALE_CAPTURE";

export function nearestLocation(pos: LatLng, locations: GeofenceTarget[]) {
  let best: { loc: GeofenceTarget; distanceM: number } | null = null;
  for (const loc of locations) {
    const d = haversineM(pos, loc);
    if (!best || d < best.distanceM) best = { loc, distanceM: d };
  }
  return best;
}

/** "850 m" or "12 km": nobody pictures 12,340 metres. */
const awayText = (m: number) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} km`);

function reject(code: CheckinRejectCode, message: string, flags: string[], distanceM: number | null, status: "REJECTED" | "FLAGGED" = "REJECTED"): CheckinDecision {
  return { ok: false, status, code, message, flags: [...flags, code.toLowerCase()], distanceM };
}

export function evaluateCheckin(f: CheckinFacts, cfg: CheckinConfig): CheckinDecision {
  const flags: string[] = [];

  // 1. Offline capture must be recent; we never back-date beyond the skew window.
  if (f.clientCapturedAt) {
    const ageMin = (f.now.getTime() - f.clientCapturedAt.getTime()) / 60_000;
    if (ageMin > cfg.maxClientClockSkewMinutes || ageMin < -2)
      return reject("STALE_CAPTURE", "That check-in waited too long. Please check in again while you're there.", flags, null);
    flags.push("offline_queued");
  }

  // 2. A rotating in-store code was supplied but is wrong.
  if (f.qrValid === false) return reject("INVALID_CODE", "That counter code is old or has a typo. Ask the staff to show it again.", flags, null);

  // 3. Location proof.
  let gpsOk = false;
  let distanceM: number | null = null;
  let locationId: string | null = null;
  if (f.position) {
    const p = f.position;
    if (p.accuracyM <= 0) flags.push("zero_accuracy");
    const nearest = nearestLocation(p, f.locations);
    if (nearest) {
      distanceM = Math.round(nearest.distanceM);
      locationId = nearest.loc.id;
      // Fix pinned exactly on the listing coordinate is a classic spoofing tell.
      if (nearest.distanceM < 0.05) flags.push("exact_pin_match");
      if (p.accuracyM > cfg.maxAccuracyM) {
        if (!f.qrValid) return reject("LOW_ACCURACY", "Your phone can't tell exactly where it is. Step outside, or use the code at the counter.", flags, distanceM);
      } else {
        const allowance = Math.min(Math.max(p.accuracyM, 0), cfg.accuracyAllowanceCapM);
        gpsOk = nearest.distanceM <= nearest.loc.radiusM + allowance;
      }
    }
    // Two strong spoofing signals together → flag for review rather than reward.
    if (flags.includes("zero_accuracy") && flags.includes("exact_pin_match") && !f.qrValid)
      return reject("SUSPICIOUS_GPS", "We couldn't confirm this location. Use the code at the counter instead.", flags, distanceM, "FLAGGED");
  }

  if (!gpsOk && !f.qrValid) {
    if (f.position && distanceM !== null)
      return reject("TOO_FAR", `You're ${awayText(distanceM)} away. Come a little closer to check in.`, flags, distanceM);
    return reject("NO_PROOF", "Turn on location, or use the code at the counter.", flags, distanceM);
  }

  // 4. Impossible travel since the last verified check-in anywhere.
  if (f.lastAnywhere && f.position) {
    const km = haversineM(f.position, f.lastAnywhere) / 1000;
    const hours = Math.max((f.now.getTime() - f.lastAnywhere.at.getTime()) / 3_600_000, 1 / 60);
    if (km > 1 && km / hours > cfg.maxTravelSpeedKmh)
      return reject("IMPOSSIBLE_TRAVEL", "You were somewhere far away a moment ago. LIBO has to look at this one first.", flags, distanceM, "FLAGGED");
  }

  // 5. Duplicate / cooldown.
  if (f.lastHereAt) {
    const mins = (f.now.getTime() - f.lastHereAt.getTime()) / 60_000;
    if (mins < cfg.cooldownMinutes) {
      const wait = Math.ceil(cfg.cooldownMinutes - mins);
      const waitText = wait >= 60 ? `${Math.ceil(wait / 60)} h` : `${wait} min`;
      return reject("COOLDOWN", `You already checked in here. Come back in about ${waitText}.`, flags, distanceM);
    }
  }

  const method = gpsOk && f.qrValid ? "GPS_QR" : gpsOk ? "GPS" : "QR";
  const xpEligible = f.rewardedHereToday < cfg.maxRewardedPerBusinessPerDay;
  if (!xpEligible) flags.push("daily_cap");
  return { ok: true, method, locationId, distanceM, xpEligible, flags };
}
