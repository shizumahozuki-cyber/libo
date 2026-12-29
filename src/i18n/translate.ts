/**
 * LIBO speaks English and Filipino. English sentences in the code are the keys, so a screen
 * reads naturally in the source and anything not yet translated simply stays in English.
 * tests/unit/i18n.test.ts fails if a sentence passed to t() has no Filipino version.
 */
export type Lang = "en" | "fil";
export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;
/** `ui` holds sentences written in the screens, `said` the ones that arrive from the server. */
export interface Dict { ui: Record<string, string>; said: Record<string, string> }

export const LANG_COOKIE = "libo-lang";
export const asLang = (v: string | null | undefined): Lang => (v === "fil" ? "fil" : "en");
/** Dates and numbers: Filipino month and day names when the app is in Filipino. */
export const localeOf = (lang: Lang) => (lang === "fil" ? "fil-PH" : "en-PH");
/** Marks a sentence that is defined in one place and shown with t() in another, so the coverage test finds it. */
export const msg = (text: string) => text;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all)) : s);

/** For sentences written in the code. */
export const translator = (dict: Dict | null): T => (text, vars) => fill(dict?.ui[text] ?? text, vars);

interface Pattern { re: RegExp; names: string[]; to: string; fixed: number }
const compiled = new WeakMap<Dict, Pattern[]>();
function patterns(dict: Dict): Pattern[] {
  let list = compiled.get(dict);
  if (!list) {
    list = Object.entries(dict.said).filter(([en]) => en.includes("{")).map(([en, to]) => {
      const names: string[] = [];
      // {n}, {n1}, {n2} are numbers; anything else is a name or a phrase.
      const re = en.split(/\{(\w+)\}/).map((part, i) => (i % 2 ? (names.push(part), /^n\d*$/.test(part) ? "([\\d,.]+)" : "(.+?)") : part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
      return { re: new RegExp(`^${re}$`), names, to, fixed: en.replace(/\{\w+\}/g, "").length };
    });
    compiled.set(dict, list.sort((a, b) => b.fixed - a.fixed));
  }
  return list;
}

/**
 * For sentences that arrive ready-made: from the server, the database or the game rules. A known sentence is
 * swapped, one with a name or number inside is matched to its template, and an owner's own words stay as they are.
 */
export const sayer = (dict: Dict | null) => (text: string): string => {
  if (!dict || !text) return text;
  const known = (s: string) => dict.said[s] ?? dict.ui[s];
  const exact = known(text);
  if (exact) return exact;
  for (const p of patterns(dict)) {
    const m = p.re.exec(text);
    if (m) return fill(p.to, Object.fromEntries(p.names.map((n, i) => [n, known(m[i + 1]!) ?? m[i + 1]!])));
  }
  return text;
};
