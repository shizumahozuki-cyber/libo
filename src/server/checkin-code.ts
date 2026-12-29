import "server-only";
import { codeFromBytes, hmac, normalizeCode, safeEqual } from "./crypto";
import { env } from "./env";

/**
 * Rotating in-store check-in codes (TOTP-style). The business screen shows the
 * current code/QR; it changes every `windowSeconds`. We accept the current and the
 * previous window to tolerate a slow scan. Secrets never leave the server.
 */
function codeForWindow(businessSecret: string, businessId: string, window: number) {
  return codeFromBytes(hmac(`${env.AUTH_SECRET}:${businessSecret}`, `${businessId}:${window}`), 6);
}

export function currentCheckinCode(businessSecret: string, businessId: string, windowSeconds: number, now = Date.now()) {
  const window = Math.floor(now / 1000 / windowSeconds);
  const expiresAt = (window + 1) * windowSeconds * 1000;
  return { code: codeForWindow(businessSecret, businessId, window), expiresAt };
}

export function verifyCheckinCode(input: string, businessSecret: string, businessId: string, windowSeconds: number, now = Date.now()) {
  const code = normalizeCode(input);
  const window = Math.floor(now / 1000 / windowSeconds);
  return [window, window - 1].some((w) => safeEqual(code, codeForWindow(businessSecret, businessId, w)));
}

/** QR payload for the in-store check-in poster/screen. */
export const checkinQrPayload = (businessSlug: string, code: string) => `libo://checkin/${businessSlug}?c=${code}`;
