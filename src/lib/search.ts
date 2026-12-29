/**
 * What someone means when they type in the search box, in English or Filipino: a kind of place, a town,
 * or a wish such as "near me", "with rewards" or "open now". The server and the phone demo share these
 * rules, so both find the same places.
 */
export interface SearchIntents {
  categories?: string[];
  nearMe?: boolean;
  rareKins?: boolean;
  rewards?: boolean;
  openNow?: boolean;
  isNew?: boolean;
  quests?: boolean;
  events?: boolean;
  thingsToDo?: boolean;
}
export interface ParsedSearch {
  /** What's left after the known words: looked for in names, descriptions and tags. */
  text: string;
  place: string | null;
  intents: SearchIntents;
}
export type Suggestion = { kind: "place"; label: string; href: string; about: string[] } | { kind: "query"; label: string };

export const THINGS_TO_DO = ["entertainment", "arts", "nature", "gaming", "family", "travel", "fitness"];
export const FIRST_SUGGESTIONS: Suggestion[] = ["Coffee near me", "Restaurants with rewards", "Rare Kins", "Cafés in Daet", "Things to do"].map((label) => ({ kind: "query", label }));

/** Words that name a kind of place. */
const KIND_OF: Record<string, string> = {
  cafe: "coffee", cafes: "coffee", café: "coffee", cafés: "coffee", coffee: "coffee",
  food: "food", restaurant: "food", restaurants: "food", eat: "food",
  shop: "shopping", shops: "shopping", shopping: "shopping",
  bar: "nightlife", bars: "nightlife", nightlife: "nightlife",
  gym: "fitness", fitness: "fitness", art: "arts", arts: "arts", gallery: "arts", museum: "arts",
  park: "nature", parks: "nature", nature: "nature", games: "gaming", gaming: "gaming", arcade: "gaming",
};

/** Filipino is turned into the English the rules below understand: whole phrases first, then single words. */
const PHRASES: [RegExp, string][] = [
  [/\s(na )?malapit( sa akin| sa iyo| dito)?(?=\s)/g, " near me"],
  [/\s(pam)?bihirang? (mga )?kins?(?=\s)/g, " rare kins"],
  [/\s(na )?(may|meron|merong|mayroong) (mga )?(rewards?|premyo)(?=\s)/g, " with rewards"],
  [/\s(na )?bukas (ngayon|na|pa)(?=\s)/g, " open now"],
  [/\s(puwede|pwede)ng gawin(?=\s)/g, " things to do"],
  [/\sgala sa gabi(?=\s)/g, " nightlife"],
];
const WORDS: Record<string, string> = {
  kape: "coffee", kapihan: "cafe", kapehan: "cafe",
  kain: "eat", kumain: "eat", kainan: "restaurant", kainang: "restaurant", karinderya: "restaurant", pagkain: "food",
  tindahan: "shop", mamili: "shopping", pamimili: "shopping", inuman: "bar", ehersisyo: "fitness",
  sining: "arts", museo: "museum", kalikasan: "nature", parke: "park", laro: "games",
  libangan: "entertainment", pasyalan: "travel", pamilya: "family", bago: "new", bagong: "new",
  tugtugan: "music", dagat: "beach", tinapay: "pastries", tahimik: "quiet",
};
const FILLERS = new Set(["mga", "ang", "place", "places", "lugar"]);

export function parseSearch(raw: string): ParsedSearch {
  let q = ` ${raw.toLowerCase().trim().replace(/\s+/g, " ")} `;
  for (const [re, english] of PHRASES) q = q.replace(re, english);
  q = ` ${q.trim().split(" ").map((w) => WORDS[w] ?? w).filter((w) => !FILLERS.has(w)).join(" ")} `;

  const intents: SearchIntents = {};
  const take = (re: RegExp) => {
    const hit = re.test(q);
    if (hit) q = q.replace(re, " ");
    return hit;
  };
  if (take(/\b(near me|nearby|around me)\b/)) intents.nearMe = true;
  if (take(/\brare\s*kins?\b/)) intents.rareKins = true;
  if (take(/\b(with\s+)?rewards?\b/)) intents.rewards = true;
  if (take(/\bopen\s*now\b/)) intents.openNow = true;
  if (take(/\b(new|newest)\b/)) intents.isNew = true;
  if (take(/\bquests?\b/)) intents.quests = true;
  if (take(/\b(events?|happening)\b/)) intents.events = true;
  if (take(/\bthings to do\b/)) intents.thingsToDo = true;
  let place: string | null = null;
  const where = q.match(/\s(?:in|at|sa)\s+([\p{L}\s.-]+?)\s*$/u);
  if (where) {
    place = where[1]!.trim();
    q = q.replace(where[0], " ");
  }
  const kinds = new Set<string>();
  const rest: string[] = [];
  for (const w of q.split(/\s+/).filter(Boolean)) {
    if (KIND_OF[w]) kinds.add(KIND_OF[w]);
    else rest.push(w);
  }
  if (kinds.size) intents.categories = [...kinds];
  return { text: rest.join(" "), place, intents };
}

/** A place whose name was typed is always found, even when its name also means something ("Kanto Kape"). */
export const isNamed = (name: string, raw: string) => raw.trim().length > 1 && name.toLowerCase().includes(raw.trim().toLowerCase());

/** Kinds of places whose word begins with what was typed, in either language: "kap" and "cof" both mean coffee. */
export function kindsLike(typed: string): string[] {
  const p = typed.trim().toLowerCase();
  if (p.length < 2) return [];
  const kinds = [...Object.keys(KIND_OF).map((w) => [w, w]), ...Object.entries(WORDS)].filter(([w]) => w!.startsWith(p)).map(([, english]) => KIND_OF[english!] ?? english!);
  return [...new Set(kinds)];
}

export const suggest = (found: { kinds: string[]; places: { name: string; slug: string; about: string[] }[]; areas: string[] }): Suggestion[] => [
  ...found.kinds.slice(0, 3).map((k) => ({ kind: "query" as const, label: `${k} near me` })),
  ...found.places.slice(0, 5).map((b) => ({ kind: "place" as const, label: b.name, href: `/place/${b.slug}`, about: b.about })),
  ...found.areas.slice(0, 3).map((a) => ({ kind: "query" as const, label: `Things to do in ${a}` })),
];
