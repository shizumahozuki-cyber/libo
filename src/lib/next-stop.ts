/** Remembers the place someone scanned before they had an account. */
export const NEXT_COOKIE = "libo-next";

/** Only ever a place inside LIBO, whatever the cookie says. */
export const safeStop = (v: string | undefined) => (v && /^\/place\/[a-z0-9][a-z0-9-]{0,63}(\?checkin=1)?$/.test(v) ? v : null);

/** Returns the remembered place once, then forgets it. */
export function takeNextStop(): string | null {
  const raw = document.cookie.match(new RegExp(`(?:^|; )${NEXT_COOKIE}=([^;]*)`))?.[1];
  if (!raw) return null;
  document.cookie = `${NEXT_COOKIE}=; path=/; max-age=0; samesite=lax`;
  let stop = raw;
  for (let i = 0; i < 2 && stop.includes("%"); i++) {
    try {
      stop = decodeURIComponent(stop);
    } catch {
      return null;
    }
  }
  return safeStop(stop);
}
