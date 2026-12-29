import { describe, expect, it } from "vitest";
import { DEFAULT_GAME_CONFIG, evaluateCheckin, haversineM, type CheckinFacts } from "@/lib/game";

const cfg = DEFAULT_GAME_CONFIG.checkin;
const shop = { id: "loc1", lat: 14.5547, lng: 121.0244, radiusM: 80 };
const now = new Date("2026-11-28T10:00:00Z");
const facts = (o: Partial<CheckinFacts> = {}): CheckinFacts => ({
  now,
  position: { lat: 14.5549, lng: 121.0245, accuracyM: 12 },
  clientCapturedAt: null,
  qrValid: null,
  locations: [shop],
  lastHereAt: null,
  rewardedHereToday: 0,
  lastAnywhere: null,
  ...o,
});

describe("check-in validation", () => {
  it("accepts a GPS fix inside the geofence", () => {
    const d = evaluateCheckin(facts(), cfg);
    expect(d.ok).toBe(true);
    if (d.ok) {
      expect(d.method).toBe("GPS");
      expect(d.xpEligible).toBe(true);
      expect(d.distanceM).toBeLessThan(80);
    }
  });

  it("rejects when too far away", () => {
    const d = evaluateCheckin(facts({ position: { lat: 14.56, lng: 121.03, accuracyM: 10 } }), cfg);
    expect(d.ok).toBe(false);
    if (!d.ok) expect(d.code).toBe("TOO_FAR");
  });

  it("caps how much GPS inaccuracy extends the geofence", () => {
    // ~150 m away with claimed 140 m accuracy: allowance is capped at 40 m → rejected.
    const far = { lat: shop.lat + 150 / 111_320, lng: shop.lng, accuracyM: 140 };
    expect(haversineM(far, shop)).toBeGreaterThan(140);
    const d = evaluateCheckin(facts({ position: far }), cfg);
    expect(d.ok).toBe(false);
  });

  it("rejects low accuracy fixes without a code", () => {
    const d = evaluateCheckin(facts({ position: { lat: shop.lat, lng: shop.lng + 0.0001, accuracyM: 500 } }), cfg);
    expect(!d.ok && d.code).toBe("LOW_ACCURACY");
  });

  it("accepts a valid in-store code without GPS", () => {
    const d = evaluateCheckin(facts({ position: null, qrValid: true }), cfg);
    expect(d.ok && d.method).toBe("QR");
  });

  it("combines GPS and code", () => {
    const d = evaluateCheckin(facts({ qrValid: true }), cfg);
    expect(d.ok && d.method).toBe("GPS_QR");
  });

  it("rejects an invalid code even when GPS is fine", () => {
    const d = evaluateCheckin(facts({ qrValid: false }), cfg);
    expect(!d.ok && d.code).toBe("INVALID_CODE");
  });

  it("rejects with no proof at all", () => {
    const d = evaluateCheckin(facts({ position: null }), cfg);
    expect(!d.ok && d.code).toBe("NO_PROOF");
  });

  it("enforces the cooldown (duplicate prevention)", () => {
    const d = evaluateCheckin(facts({ lastHereAt: new Date(now.getTime() - 30 * 60_000) }), cfg);
    expect(!d.ok && d.code).toBe("COOLDOWN");
  });

  it("allows a later visit the same day but without XP (daily cap)", () => {
    const d = evaluateCheckin(facts({ lastHereAt: new Date(now.getTime() - 5 * 3_600_000), rewardedHereToday: 1 }), cfg);
    expect(d.ok).toBe(true);
    if (d.ok) {
      expect(d.xpEligible).toBe(false);
      expect(d.flags).toContain("daily_cap");
    }
  });

  it("flags impossible travel", () => {
    // Cebu 10 minutes ago → Makati now
    const d = evaluateCheckin(facts({ lastAnywhere: { at: new Date(now.getTime() - 10 * 60_000), lat: 10.3157, lng: 123.8854 } }), cfg);
    expect(d.ok).toBe(false);
    if (!d.ok) {
      expect(d.code).toBe("IMPOSSIBLE_TRAVEL");
      expect(d.status).toBe("FLAGGED");
    }
  });

  it("allows plausible travel", () => {
    const d = evaluateCheckin(facts({ lastAnywhere: { at: new Date(now.getTime() - 60 * 60_000), lat: 14.6091, lng: 121.0223 } }), cfg);
    expect(d.ok).toBe(true);
  });

  it("flags a spoofed fix pinned exactly on the listing with zero accuracy", () => {
    const d = evaluateCheckin(facts({ position: { lat: shop.lat, lng: shop.lng, accuracyM: 0 } }), cfg);
    expect(!d.ok && d.code).toBe("SUSPICIOUS_GPS");
  });

  it("rejects stale offline captures", () => {
    const d = evaluateCheckin(facts({ clientCapturedAt: new Date(now.getTime() - 60 * 60_000) }), cfg);
    expect(!d.ok && d.code).toBe("STALE_CAPTURE");
  });

  it("accepts recent offline captures and marks them", () => {
    const d = evaluateCheckin(facts({ clientCapturedAt: new Date(now.getTime() - 5 * 60_000) }), cfg);
    expect(d.ok && d.flags).toContain("offline_queued");
  });
});
