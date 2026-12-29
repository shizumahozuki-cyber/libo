"use client";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, Search, X } from "lucide-react";
import { api, qs } from "@/lib/api";
import type { Suggestion } from "@/lib/search";
import type { BusinessSummaryDTO } from "@/types/dto";
import { BusinessCard } from "@/features/businesses/BusinessCard";
import { EmptyState, ErrorState } from "@/components/ui/States";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { useSay, useT } from "@/i18n";

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

export function SearchOverlay({ open, onClose, origin }: { open: boolean; onClose: () => void; origin: { lat: number; lng: number } | null }) {
  const t = useT();
  const say = useSay();
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);
  const debounced = useDebounced(text, 220);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
  }, [open]);

  const suggest = useQuery({ queryKey: ["suggest", debounced], queryFn: () => api<{ suggestions: Suggestion[] }>(`/api/search/suggest${qs({ q: debounced })}`), enabled: open && !submitted, staleTime: 60_000 });
  const results = useQuery({
    queryKey: ["search", submitted, origin?.lat.toFixed(3), origin?.lng.toFixed(3)],
    queryFn: () => api<{ results: BusinessSummaryDTO[] }>(`/api/businesses/search${qs({ q: submitted!, lat: origin?.lat, lng: origin?.lng })}`),
    enabled: Boolean(submitted),
  });

  const run = (q: string) => {
    setText(q);
    setSubmitted(q.trim() || null);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[500] overflow-y-auto bg-cream pt-safe" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} role="dialog" aria-modal aria-label={t("Search")}>
          <form
            className="sticky top-0 z-10 mx-auto flex max-w-xl items-center gap-2 bg-cream px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(text);
            }}
            role="search"
          >
            <button type="button" onClick={onClose} aria-label={t("Close search")} className="inline-flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft">
              <ArrowLeft className="size-5" />
            </button>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-orange" aria-hidden />
              <input
                ref={input}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setSubmitted(null);
                }}
                enterKeyHint="search"
                placeholder={t("Try “cafés in Daet” or “rare Kins”")}
                aria-label={t("Search LIBO")}
                className="h-12 w-full rounded-2xl border-2 border-transparent bg-white pl-12 pr-10 text-[15px] shadow-soft outline-none focus:border-orange"
              />
              {text && (
                <button type="button" onClick={() => run("")} aria-label={t("Clear")} className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft">
                  <X className="size-4" />
                </button>
              )}
            </div>
          </form>
          <div className="mx-auto max-w-xl px-4 pb-10">
            {!submitted ? (
              <ul className="space-y-1" aria-label={t("Suggestions")}>
                {[...(text.trim().length > 1 ? [{ kind: "typed" as const, label: t("Search for “{text}”", { text: text.trim() }) }] : []), ...(suggest.data?.suggestions ?? [])].map((s) => (
                  <li key={`${s.kind} ${s.label}`}>
                    <button
                      type="button"
                      onClick={() => (s.kind === "place" ? router.push(s.href) : run(s.kind === "typed" ? text : say(s.label)))}
                      className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left hover:bg-white"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-soft">{s.kind === "place" ? <MapPin className="size-4 text-orange" /> : <Search className="size-4 text-ink-soft" />}</span>
                      <span className="min-w-0"><span className="block truncate font-semibold">{s.kind === "query" ? say(s.label) : s.label}</span>{s.kind === "place" && <span className="t-caption block truncate">{s.about.map(say).join(", ")}</span>}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : results.isLoading ? (
              <div className="space-y-3"><CardSkeleton /><CardSkeleton /></div>
            ) : results.isError ? (
              <ErrorState error={results.error} onRetry={() => results.refetch()} />
            ) : results.data?.results.length ? (
              <>
                <p className="t-caption mb-3 px-1">{t(results.data.results.length === 1 ? "{n} result for “{text}”" : "{n} results for “{text}”", { n: results.data.results.length, text: submitted })}</p>
                <div className="space-y-3">{results.data.results.map((b) => <BusinessCard key={b.id} b={b} variant="row" />)}</div>
              </>
            ) : (
              <EmptyState title={t("Nothing here yet")} body={t("We couldn't find “{text}”. Try a category like coffee, food or things to do.", { text: submitted })} art="pilandok-1" />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
