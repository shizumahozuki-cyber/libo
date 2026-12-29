"use client";
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LANG_COOKIE, asLang, localeOf, sayer, translator, type Dict, type Lang, type T } from "./translate";

export { msg, type Dict, type Lang, type T } from "./translate";

interface Value { lang: Lang; setLang: (l: Lang) => Promise<void>; t: T; say: (text: string) => string }
const Ctx = createContext<Value>({ lang: "en", setLang: async () => {}, t: translator(null), say: (s) => s });

const loadFilipino = () => import("./fil").then((m) => m.fil);

/** The choice this device remembers. The cookie is for the server; the copy helps apps that drop cookies. */
export function rememberedLang(): Lang {
  const cookie = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`))?.[1];
  try {
    return asLang(cookie ?? localStorage.getItem(LANG_COOKIE));
  } catch {
    return asLang(cookie);
  }
}

function remember(l: Lang) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(LANG_COOKIE, l);
  } catch {}
}

/** The server passes the language and its words, so the first paint is already right. English phones never download the rest. */
export function LangProvider({ lang: first = "en", dict: firstDict = null, children }: { lang?: Lang; dict?: Dict | null; children: React.ReactNode }) {
  const [{ lang, dict }, set] = useState<{ lang: Lang; dict: Dict | null }>({ lang: first, dict: firstDict });
  useEffect(() => {
    document.documentElement.lang = lang === "fil" ? "fil" : "en-PH";
  }, [lang]);
  const wanted = useRef(first);
  const setLang = useCallback(async (l: Lang) => {
    wanted.current = l;
    remember(l); // before loading the words, so it survives someone leaving the page right away
    const words = l === "fil" ? await loadFilipino() : null;
    if (wanted.current === l) set({ lang: l, dict: words }); // the last tap wins, however slow the words are
  }, []);
  const value = useMemo<Value>(() => ({ lang, setLang, t: translator(dict), say: sayer(dict) }), [lang, dict, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** For sentences written in the code: t("Check in"). */
export const useT = () => useContext(Ctx).t;
/** For sentences that arrive ready-made from the server: say(failure.message). */
export const useSay = () => useContext(Ctx).say;
export const useLang = () => {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, locale: localeOf(lang) };
};

/** Words in a chosen language, whatever the app itself is set to. The counter poster uses this. */
export function useTranslator(lang: Lang): T {
  const app = useContext(Ctx);
  const [dict, setDict] = useState<Dict | null>(null);
  useEffect(() => {
    if (lang === "fil" && app.lang !== "fil" && !dict) void loadFilipino().then(setDict);
  }, [lang, app.lang, dict]);
  return useMemo(() => (lang === app.lang ? app.t : translator(lang === "fil" ? dict : null)), [lang, app, dict]);
}

/** A translated sentence with something other than plain text inside: <Rich text={t("Only at {place}.")} parts={{ place: <b>…</b> }} /> */
export function Rich({ text, parts }: { text: string; parts: Record<string, React.ReactNode> }) {
  return <>{text.split(/\{(\w+)\}/).map((s, i) => <Fragment key={i}>{i % 2 ? (parts[s] ?? `{${s}}`) : s}</Fragment>)}</>;
}
