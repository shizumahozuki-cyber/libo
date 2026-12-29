"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LANG_COOKIE, asLang, localeOf, translator, type Lang, type T } from "./translate";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: T }>({ lang: "en", setLang: () => {}, t: translator("en") });

const fromCookie = () => asLang(document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`))?.[1]);

/** `initial` comes from the server's copy of the cookie, so the first paint is already in the right language. */
export function LangProvider({ initial, children }: { initial?: Lang; children: React.ReactNode }) {
  const [lang, set] = useState<Lang>(() => initial ?? (typeof document === "undefined" ? "en" : fromCookie()));
  useEffect(() => {
    document.documentElement.lang = lang === "fil" ? "fil" : "en-PH";
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    set(l);
  }, []);
  const value = useMemo(() => ({ lang, setLang, t: translator(lang) }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx).t;
export type { T } from "./translate";
export const useLang = () => {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, locale: localeOf(lang) };
};
