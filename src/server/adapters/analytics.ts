import "server-only";
import { db } from "../db";
import { env } from "../env";

/** Canonical product analytics events. Add new names here so they stay consistent. */
export type AnalyticsEventName =
  | "app_opened"
  | "signup_completed"
  | "onboarding_completed"
  | "location_permission_granted"
  | "location_permission_denied"
  | "map_impression"
  | "business_viewed"
  | "business_saved"
  | "search_performed"
  | "checkin_started"
  | "checkin_completed"
  | "checkin_rejected"
  | "xp_earned"
  | "kin_collected"
  | "kin_level_up"
  | "kin_evolved"
  | "kin_viewed"
  | "quest_started"
  | "quest_completed"
  | "quest_claimed"
  | "reward_unlocked"
  | "reward_redemption_started"
  | "reward_redeemed"
  | "business_created"
  | "business_verified"
  | "event_joined";

export const CLIENT_TRACKABLE: AnalyticsEventName[] = [
  "app_opened",
  "location_permission_granted",
  "location_permission_denied",
  "map_impression",
  "search_performed",
  "checkin_started",
];

export interface AnalyticsPayload {
  userId?: string | null;
  businessId?: string | null;
  properties?: Record<string, string | number | boolean | null>;
}

export interface AnalyticsDriver {
  track(name: AnalyticsEventName, payload: AnalyticsPayload): Promise<void>;
  trackMany(events: { name: AnalyticsEventName; payload: AnalyticsPayload }[]): Promise<void>;
}

const dbDriver: AnalyticsDriver = {
  async track(name, p) {
    await db.analyticsEvent.create({ data: { name, userId: p.userId ?? null, businessId: p.businessId ?? null, properties: p.properties ?? {} } });
  },
  async trackMany(events) {
    if (!events.length) return;
    await db.analyticsEvent.createMany({
      data: events.map((e) => ({ name: e.name, userId: e.payload.userId ?? null, businessId: e.payload.businessId ?? null, properties: e.payload.properties ?? {} })),
    });
  },
};

const noopDriver: AnalyticsDriver = { async track() {}, async trackMany() {} };

// INTEGRATION REQUIRED: PostHog/Segment driver. Falls back to the DB driver so the business dashboard keeps working.
const driver: AnalyticsDriver = env.ANALYTICS_DRIVER === "none" ? noopDriver : dbDriver;

/** Fire-and-forget: analytics must never break a user action. */
export function track(name: AnalyticsEventName, payload: AnalyticsPayload = {}) {
  driver.track(name, payload).catch((e) => console.warn("[analytics] failed", name, e));
}
export function trackMany(events: { name: AnalyticsEventName; payload: AnalyticsPayload }[]) {
  driver.trackMany(events).catch((e) => console.warn("[analytics] failed batch", e));
}
