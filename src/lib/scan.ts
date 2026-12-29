/** What a LIBO code says, wherever it was scanned. Anything else is "unknown", never an error. */
export type Scan =
  | { kind: "redeem"; token: string }
  | { kind: "checkin"; slug: string; code: string }
  | { kind: "place"; slug: string }
  | { kind: "friend"; username: string; code: string }
  | { kind: "code"; code: string }
  | { kind: "unknown" };

const SLUG = "[a-z0-9][a-z0-9-]{0,63}";

export function readScan(raw: string): Scan {
  const text = raw.trim();
  const redeem = text.match(/^libo:\/\/redeem\/([\w.~=-]{4,400})$/i);
  if (redeem) return { kind: "redeem", token: redeem[1]! };
  const checkin = text.match(new RegExp(`^libo://checkin/(${SLUG})\\?c=([A-Za-z0-9]{4,12})$`, "i"));
  if (checkin) return { kind: "checkin", slug: checkin[1]!.toLowerCase(), code: checkin[2]!.toUpperCase() };
  const friend = text.match(/^libo:\/\/friend\/([a-z0-9_.]{3,24})\?c=([\w-]{4,400})$/i);
  if (friend) return { kind: "friend", username: friend[1]!.toLowerCase(), code: friend[2]! };
  // The counter poster: a normal web link, so any phone camera can open it too.
  const place = text.match(new RegExp(`^https?://\\S+/c/(${SLUG})/?$`, "i"));
  if (place) return { kind: "place", slug: place[1]!.toLowerCase() };
  if (/^[A-Z0-9]{6}$/i.test(text)) return { kind: "code", code: text.toUpperCase() };
  return { kind: "unknown" };
}

/** Path printed on posters; the page it opens starts a check-in. */
export const posterPath = (slug: string) => `/c/${slug}`;
