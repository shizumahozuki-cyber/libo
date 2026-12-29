/**
 * Caring for a Kin. Pure rules, shared by the server and the phone demo.
 *
 * Hearts fade by one a day and come back with snacks and a hello. At zero a Kin naps: it never gets
 * sick, leaves or loses a level, and nothing here makes it grow faster. Growing takes real visits.
 */
export const SNACKS = ["pandesal", "pinya", "angko", "pili", "buko"] as const;
export type Snack = (typeof SNACKS)[number];
export const isSnack = (s: string): s is Snack => (SNACKS as readonly string[]).includes(s);

export const MAX_HEARTS = 5;
/** Enough for a while; keeps a snack worth something. */
export const SNACK_LIMIT = 20;
const DAY = 86_400_000;

/** The snack that comes with a visit: what that kind of place would hand you. */
const BY_CATEGORY: Record<string, Snack> = {
  coffee: "pandesal", food: "angko", family: "angko", lifestyle: "angko", travel: "pinya", entertainment: "pinya",
  gaming: "pinya", shopping: "pili", arts: "pili", nightlife: "pili", nature: "buko", fitness: "buko",
};
export const snackFor = (category: string): Snack => BY_CATEGORY[category] ?? "pandesal";

export function favouriteOf(species: { slug: string; favouriteSnack?: string | null }): Snack {
  if (species.favouriteSnack && isSnack(species.favouriteSnack)) return species.favouriteSnack;
  let h = 0;
  for (const c of species.slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SNACKS[h % SNACKS.length]!;
}

export interface CareState { hearts: number; heartsAt: Date; fed: number; pettedOn: string | null }

export const heartsNow = (c: Pick<CareState, "hearts" | "heartsAt">, now: Date): number =>
  Math.max(0, Math.min(MAX_HEARTS, c.hearts) - Math.floor(Math.max(0, now.getTime() - c.heartsAt.getTime()) / DAY));

/** A favourite snack counts double. A full Kin still enjoys it, and still learns from it. */
export function feed(c: CareState, snack: Snack, favourite: Snack, now: Date): CareState {
  return { ...c, hearts: Math.min(MAX_HEARTS, heartsNow(c, now) + (snack === favourite ? 2 : 1)), heartsAt: now, fed: c.fed + 1 };
}

/** The first hello of the day is worth a heart. After that it's just nice. */
export function pet(c: CareState, today: string, now: Date): CareState {
  if (c.pettedOn === today) return c;
  return { ...c, hearts: Math.min(MAX_HEARTS, heartsNow(c, now) + 1), heartsAt: now, pettedOn: today };
}

/** Tricks a Kin learns from the snacks it has eaten. */
export const TRICKS = [
  { key: "wave", after: 0 },
  { key: "spin", after: 3 },
  { key: "budots", after: 7 },
  { key: "mano", after: 12 },
] as const;
export type Trick = (typeof TRICKS)[number]["key"];
export const tricksKnown = (fed: number): Trick[] => TRICKS.filter((t) => fed >= t.after).map((t) => t.key);
export const trickLearned = (before: number, after: number): Trick | null => TRICKS.find((t) => before < t.after && after >= t.after)?.key ?? null;
