"use client";
import { toast } from "@/components/ui/Toast";
import { useLang, useSay, useT } from "@/i18n";
import { cn } from "@/lib/cn";

/** Each language is written in itself, so it can always be found. */
export function LangSwitch({ className, onDark }: { className?: string; onDark?: boolean }) {
  const t = useT();
  const say = useSay();
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label={t("Language")} className={cn("inline-flex rounded-chip p-1", onDark ? "bg-dark/15" : "bg-ink/6", className)}>
      {([["en", "English"], ["fil", "Filipino"]] as const).map(([value, label]) => (
        <button key={value} type="button" lang={value} aria-pressed={lang === value} onClick={() => setLang(value).catch(() => toast.error(say("You seem to be offline. Check your connection and try again.")))} className={cn("min-h-10 flex-1 rounded-chip px-4 text-sm font-semibold", lang === value ? "bg-white text-ink shadow-soft" : onDark ? "text-dark" : "text-ink-soft")}>{label}</button>
      ))}
    </div>
  );
}
