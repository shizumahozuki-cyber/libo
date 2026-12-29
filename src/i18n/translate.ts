import { fil } from "./fil";

/**
 * LIBO speaks English and Filipino. English sentences in the code are the keys, so a screen
 * reads naturally in the source and anything not yet translated simply stays in English.
 * tests/unit/i18n.test.ts fails if a sentence passed to t() has no Filipino version.
 */
export type Lang = "en" | "fil";
export type Vars = Record<string, string | number>;
export type T = (text: string, vars?: Vars) => string;

export const LANG_COOKIE = "libo-lang";
export const asLang = (v: string | null | undefined): Lang => (v === "fil" ? "fil" : "en");

export function translate(lang: Lang, text: string, vars?: Vars): string {
  const s = lang === "fil" ? (fil[text] ?? text) : text;
  return vars ? s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all)) : s;
}

export const translator = (lang: Lang): T => (text, vars) => translate(lang, text, vars);
/** Dates and numbers: Filipino month and day names when the app is in Filipino. */
export const localeOf = (lang: Lang) => (lang === "fil" ? "fil-PH" : "en-PH");
