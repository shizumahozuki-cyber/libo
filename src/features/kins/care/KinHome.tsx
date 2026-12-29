"use client";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart, Lock } from "lucide-react";
import { toast } from "@/components/ui/Toast";
import { KinArt } from "@/features/kins/art/KinArt";
import type { KinDetailDTO } from "@/hooks/queries";
import { useSay, useT } from "@/i18n";
import { api } from "@/lib/api";
import { MAX_HEARTS, SNACKS, TRICKS, type Snack, type Trick } from "@/lib/game/care";
import type { CareResultDTO } from "@/types/dto";
import { cn } from "@/lib/cn";
import { Room } from "./Room";
import { SnackArt } from "./SnackArt";
import { useTricks } from "./useTricks";
import { SNACK_FROM, SNACK_NAME, TRICK_NAME } from "./words";

interface Bit { id: number; x: number; y: number; delay: number; kind: "heart" | "crumb" | "note" }
let seq = 0;

/** Where a Kin lives and is looked after: feed it, pat it, ask for a trick. */
export function KinHome({ detail, artworkKey, rug, kite, children }: { detail: KinDetailDTO; artworkKey: string; rug: string; kite?: boolean; children?: React.ReactNode }) {
  const t = useT();
  const say = useSay();
  const qc = useQueryClient();
  const reduce = useReducedMotion();
  const { species, progress, care, snacks } = detail;
  const { ref: body, perform } = useTricks();
  const stage = useRef<HTMLDivElement>(null);
  const [bits, setBits] = useState<Bit[]>([]);
  const [flying, setFlying] = useState<{ id: number; snack: Snack; from: { x: number; y: number }; to: { x: number; y: number } } | null>(null);
  const [line, setLine] = useState<{ id: number; text: string } | null>(null);
  const strokes = useRef(0);
  const hush = useRef<ReturnType<typeof setTimeout>>(undefined);

  const mood = care.hearts === 0 ? t("Zzz…") : care.hearts <= 2 ? t("Do I smell {snack}?", { snack: t(SNACK_NAME[care.favourite]).toLowerCase() }) : care.hearts < MAX_HEARTS ? t("Where are we going today?") : t("Best day ever!");
  const speak = (text: string, ms = 2400) => {
    clearTimeout(hush.current);
    setLine({ id: ++seq, text });
    hush.current = setTimeout(() => setLine(null), ms);
  };
  useEffect(() => () => clearTimeout(hush.current), []);

  const burst = (kind: Bit["kind"], n: number) => {
    const made = Array.from({ length: n }, (_, i) => ({ id: ++seq, x: (i - (n - 1) / 2) * (kind === "note" ? 58 : 30) + (Math.random() - 0.5) * 16, y: kind === "crumb" ? 20 : -20 - Math.random() * 30, delay: i * (kind === "note" ? 0.22 : 0.06), kind }));
    setBits((b) => [...b.slice(-20), ...made]);
    setTimeout(() => setBits((b) => b.filter((x) => !made.includes(x))), 2600);
  };

  const tend = useMutation({
    mutationFn: (body: { action: "feed"; snack: Snack } | { action: "pet" }) => api<CareResultDTO>(`/api/kins/${progress.id}/care`, { body }),
    onSuccess: (r) => {
      qc.setQueryData<KinDetailDTO>(["kin", progress.id], (d) => (d ? { ...d, care: r.care, snacks: r.snacks } : d));
      void qc.invalidateQueries({ queryKey: ["me"] });
      if (r.learned) {
        const trick = r.learned;
        setTimeout(() => {
          toast.success(t("{kin} learned something: {trick}!", { kin: species.name, trick: t(TRICK_NAME[trick]) }));
          show(trick);
        }, 1300);
      }
    },
    onError: (e) => toast.error(say(e.message)),
  });

  const show = (trick: Trick) => {
    void perform(trick);
    if (trick === "budots") burst("note", 5);
    if (trick === "mano") speak(t("Mano po!"));
    if (trick === "wave") speak(t("Hello!"));
  };

  const give = (snack: Snack, el: HTMLElement) => {
    if (tend.isPending || flying) return;
    if (snacks[snack] < 1) {
      toast.info(t("No {snack} in your bag. You get one {where}.", { snack: t(SNACK_NAME[snack]).toLowerCase(), where: t(SNACK_FROM[snack]) }));
      return;
    }
    const box = stage.current!.getBoundingClientRect();
    const a = el.getBoundingClientRect();
    const b = body.current!.getBoundingClientRect();
    const eat = () => {
      setFlying(null);
      const loved = snack === care.favourite;
      void perform(loved ? "hop" : "munch");
      burst("crumb", 5);
      burst("heart", loved ? 5 : 2);
      speak(loved ? t("{snack}! My favourite!", { snack: t(SNACK_NAME[snack]) }) : t("Yum! Salamat!"));
      tend.mutate({ action: "feed", snack });
    };
    if (reduce) return eat();
    setFlying({ id: ++seq, snack, from: { x: a.left + a.width / 2 - box.left - 28, y: a.top - box.top }, to: { x: b.left + b.width / 2 - box.left - 28, y: b.top + b.height * 0.55 - box.top } });
    setTimeout(eat, 430);
  };

  const pat = () => {
    void perform("wriggle");
    burst("heart", care.pettedToday ? 1 : 3);
    speak(care.hearts === 0 ? t("Oh! Hello you.") : t("Hee hee!"), 1400);
    if (!care.pettedToday && !tend.isPending) tend.mutate({ action: "pet" });
  };

  return (
    <section aria-label={t("Looking after {kin}", { kin: species.name })}>
      <Room rug={rug} kite={kite} className="pb-5 pt-safe sm:rounded-sheet">
        <div ref={stage} className="relative">
          {children}
          {/* what it's thinking */}
          <div className="absolute right-4 top-16 z-10 flex max-w-[56%] justify-end" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p key={line?.id ?? "mood"} initial={{ opacity: 0, scale: 0.8, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ type: "spring", stiffness: 420, damping: 26 }} className="relative origin-bottom rounded-3xl bg-white px-4 py-2.5 font-display text-lg font-semibold leading-tight shadow-card after:absolute after:-bottom-1.5 after:left-6 after:size-4 after:rotate-45 after:rounded-[4px] after:bg-white">{line?.text ?? mood}</motion.p>
            </AnimatePresence>
          </div>
          {/* the Kin */}
          <div className="flex justify-center pt-28">
            <button
              type="button"
              aria-label={t("Pat {kin}", { kin: species.name })}
              onClick={pat}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" && !e.buttons) return;
                strokes.current += Math.abs(e.movementX) + Math.abs(e.movementY);
                if (strokes.current > 130) { strokes.current = 0; pat(); }
              }}
              className="touch-pan-y rounded-full outline-offset-8"
            >
              <span className={cn("block", care.hearts === 0 ? "animate-breathe-slow" : "animate-breathe")}>
                <span ref={body} className="block origin-bottom will-change-transform"><KinArt artworkKey={artworkKey} size={228} title={species.name} /></span>
              </span>
            </button>
          </div>
          <div className="pointer-events-none absolute left-1/2 top-60 z-10" aria-hidden>
            <AnimatePresence>
              {bits.map((b) => (
                <motion.span key={b.id} className="absolute" initial={{ x: b.x * 0.4, y: 10, opacity: 0, scale: 0.4 }} animate={b.kind === "crumb" ? { x: b.x * 1.5, y: 70, opacity: [0, 1, 1, 0], scale: 1 } : { x: b.x, y: b.y - 90, opacity: [0, 1, 1, 0], scale: 1, rotate: b.x / 3 }} transition={{ duration: b.kind === "crumb" ? 0.7 : 1.5, delay: b.delay, ease: "easeOut" }}>
                  {b.kind === "heart" ? <Heart className="size-7 fill-coral text-dark" strokeWidth={1.8} /> : b.kind === "crumb" ? <span className="block size-2 rounded-full bg-[#C98A45]" /> : <Note />}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
          {flying && (
            <motion.div key={flying.id} className="pointer-events-none absolute left-0 top-0 z-20" initial={{ x: flying.from.x, y: flying.from.y, scale: 1 }} animate={{ x: flying.to.x, y: [flying.from.y, Math.min(flying.from.y, flying.to.y) - 40, flying.to.y], scale: [1, 1.15, 0.4], rotate: 25 }} transition={{ duration: 0.43, ease: "easeIn" }} aria-hidden><SnackArt snack={flying.snack} size={56} /></motion.div>
          )}
          <div className="mt-3 flex justify-center gap-1.5" role="img" aria-label={t("{n} of {max} hearts", { n: care.hearts, max: MAX_HEARTS })}>
            {Array.from({ length: MAX_HEARTS }, (_, i) => (
              <motion.span key={i} initial={false} animate={{ scale: i < care.hearts ? 1 : 0.86 }} transition={{ type: "spring", stiffness: 500, damping: 14, delay: i < care.hearts ? i * 0.04 : 0 }}><Heart className={cn("size-8", i < care.hearts ? "fill-coral text-dark" : "fill-white/70 text-dark/35")} strokeWidth={1.8} /></motion.span>
            ))}
          </div>
          <div className="mx-auto mt-4 flex max-w-md justify-center gap-2 px-4">
            {TRICKS.map((x) => {
              const known = care.fed >= x.after;
              const left = x.after - care.fed;
              return known ? (
                <button type="button" key={x.key} onClick={() => show(x.key)} className="min-h-11 flex-1 rounded-chip bg-white px-2 text-sm font-semibold shadow-soft transition active:scale-95">{t(TRICK_NAME[x.key])}</button>
              ) : (
                <span key={x.key} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-chip bg-white/45 px-2 text-sm font-semibold text-ink-soft" aria-label={t(left === 1 ? "Learns another trick after {n} more snack" : "Learns another trick after {n} more snacks", { n: left })}><Lock className="size-3.5" aria-hidden /> {left}</span>
              );
            })}
          </div>
        </div>
      </Room>
      {/* the bag */}
      <div className="relative z-10 mx-4 -mt-3 rounded-card bg-white p-3 shadow-lift">
        <ul className="grid grid-cols-5 gap-1">
          {SNACKS.map((s) => {
            const n = snacks[s];
            const loved = s === care.favourite;
            return (
              <li key={s}>
                <button type="button" onClick={(e) => give(s, e.currentTarget)} aria-label={t("Give {snack}, {n} left", { snack: t(SNACK_NAME[s]).toLowerCase(), n })} className={cn("relative flex w-full flex-col items-center rounded-2xl py-2 transition active:scale-90", loved && "bg-orange-soft/70")}>
                  <SnackArt snack={s} size={48} className={n ? undefined : "opacity-30 grayscale"} />
                  <span className="mt-0.5 text-xs font-semibold leading-tight">{t(SNACK_NAME[s])}</span>
                  <span className={cn("absolute right-0.5 top-0.5 flex min-w-5.5 items-center justify-center rounded-full px-1 text-xs font-bold leading-[22px]", n ? "bg-dark text-cream" : "bg-ink/10 text-ink-soft")}>{n}</span>
                  {loved && <Heart className="absolute left-1.5 top-1.5 size-4 fill-coral text-coral" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="t-caption mt-2 px-1 text-center">{t("Every visit comes with a snack. {kin} loves {snack}, {where}.", { kin: species.name, snack: t(SNACK_NAME[care.favourite]).toLowerCase(), where: t(SNACK_FROM[care.favourite]) })}</p>
      </div>
    </section>
  );
}

const Note = () => <svg viewBox="0 0 24 24" className="size-8" aria-hidden><path d="M9 18V6l10-2v11" fill="none" stroke="#291D25" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" /><circle cx="6.5" cy="18" r="3" fill="#8B6CFF" stroke="#291D25" strokeWidth="2" /><circle cx="16.5" cy="15" r="3" fill="#8B6CFF" stroke="#291D25" strokeWidth="2" /></svg>;
