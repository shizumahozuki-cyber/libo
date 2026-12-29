"use client";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Award, Check, Flame, Gift, ScrollText, Sparkles } from "lucide-react";
import { useCelebration } from "./store";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RarityBadge } from "@/components/ui/Badge";
import type { CheckinSuccess } from "@/types/checkin";
import type { RarityDTO } from "@/types/dto";
import { SnackArt } from "@/features/kins/care/SnackArt";
import { SNACK_NAME } from "@/features/kins/care/words";
import { Rich, useSay, useT } from "@/i18n";

type Step = "checkin" | "kin" | "evolve" | "unlocks";

function stepsFor(r: CheckinSuccess): Step[] {
  const s: Step[] = ["checkin"];
  if (r.kin) s.push("kin");
  if (r.kin?.evolved) s.push("evolve");
  if (r.rewardsUnlocked.length || r.badgesEarned.length || r.questsCompleted.length) s.push("unlocks");
  return s;
}

function CountUp({ to, prefix = "+" }: { to: number; prefix?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(reduce ? to : 0);
  const text = useTransform(mv, (v) => `${prefix}${Math.round(v).toLocaleString()}`);
  useEffect(() => {
    if (reduce) return;
    const c = animate(mv, to, { duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.35 });
    return () => c.stop();
  }, [to, mv, reduce]);
  return <motion.span>{text}</motion.span>;
}

function Confetti() {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({ x: (Math.random() - 0.5) * 340, y: -140 - Math.random() * 200, r: Math.random() * 360, c: ["#FF7A24", "#FFC857", "#43B7A5", "#8B6CFF", "#FF6B4A"][i % 5], d: Math.random() * 0.2 })),
    [],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/3" aria-hidden>
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block h-3 w-2 rounded-sm"
          style={{ background: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 380], opacity: [1, 1, 0], rotate: b.r * 3 }}
          transition={{ duration: 1.9, delay: b.d, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}

function CheckinStep({ r }: { r: CheckinSuccess }) {
  const t = useT();
  const say = useSay();
  const leveled = r.user.levelAfter > r.user.levelBefore;
  return (
    <div className="flex flex-col items-center text-center">
      <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }} className="relative flex size-24 items-center justify-center rounded-[30px] bg-teal text-white shadow-press-teal">
        <Check className="size-12" strokeWidth={3.2} aria-hidden />
        <span className="absolute inset-0 animate-pulse-ring rounded-[30px] border-4 border-teal" aria-hidden />
      </motion.div>
      <h2 className="t-display mt-5 text-white">{t("Checked in!")}</h2>
      <p className="mt-1 font-medium text-cream/80">{r.business.name}</p>

      {r.xpEligible ? (
        <>
          <div className="mt-6 font-display text-6xl font-bold text-yellow drop-shadow-[0_4px_0_rgba(0,0,0,0.25)]" aria-label={t("{n} XP earned", { n: r.xpTotalGained })}>
            <CountUp to={r.xpTotalGained} /> <span className="text-3xl">XP</span>
          </div>
          <ul className="mt-4 w-full space-y-2">
            {r.awards.map((a, i) => (
              <motion.li key={`${a.reason}-${i}`} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.12 }} className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-2.5 text-left text-sm text-cream">
                <span className="truncate pr-3">{say(a.reason)}</span>
                <span className="font-display font-semibold text-yellow">+{a.amount}</span>
              </motion.li>
            ))}
            {r.snack && (
              <motion.li initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + r.awards.length * 0.12 }} className="flex items-center justify-between rounded-2xl bg-white/10 px-4 py-1.5 text-left text-sm text-cream">
                <span>{t("A snack for your Kins: {snack}", { snack: t(SNACK_NAME[r.snack]).toLowerCase() })}</span><SnackArt snack={r.snack} size={36} />
              </motion.li>
            )}
          </ul>
        </>
      ) : (
        <p className="mt-6 max-w-xs rounded-2xl bg-white/10 px-4 py-3 text-sm text-cream">{t("You already earned today's XP here. Come back tomorrow and your Kin grows again.")}</p>
      )}

      <div className="mt-6 w-full rounded-2xl bg-white/10 p-4 text-left">
        <div className="mb-2 flex items-center justify-between text-sm text-cream">
          <span className="font-display font-semibold">{leveled ? t("You're level {n} now!", { n: r.user.levelAfter }) : t("Your level: {n}", { n: r.user.levelAfter })}</span>
          {r.streak.advanced && (
            <span className="inline-flex items-center gap-1 font-semibold text-yellow">
              <Flame className="size-4" aria-hidden /> {t(r.streak.current === 1 ? "{n} day in a row" : "{n} days in a row", { n: r.streak.current })}
            </span>
          )}
        </div>
        <ProgressBar value={r.user.ratio} animateFrom={leveled ? 0 : r.user.ratioBefore} tone="yellow" label={t("Explorer level progress")} />
      </div>
      {leveled && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2, type: "spring", stiffness: 300, damping: 14 }} className="t-badge mt-4 rounded-chip bg-yellow px-4 py-2 text-dark">
          {t("You're level {n} now!", { n: r.user.levelAfter })}
        </motion.div>
      )}
    </div>
  );
}

function KinStep({ r }: { r: CheckinSuccess }) {
  const t = useT();
  const k = r.kin!;
  const art = k.evolved ? k.previousArtworkKey : k.artworkKey;
  return (
    <div className="flex flex-col items-center text-center">
      {k.collected ? (
        <>
          <p className="t-badge text-yellow">{t("New Kin found!")}</p>
          <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 160, damping: 14 }} className="relative mt-2">
            <div className="absolute inset-6 rounded-full bg-yellow/30 blur-2xl" aria-hidden />
            <KinArt artworkKey={k.artworkKey} size={220} title={k.speciesName} />
          </motion.div>
          <h2 className="t-display mt-1 text-white">{k.speciesName}</h2>
          <div className="mt-2"><RarityBadge rarity={k.rarity as RarityDTO} /></div>
          <p className="mt-3 max-w-xs text-sm text-cream/80">{t("It comes along with you now. Visit {place} again and {kin} grows.", { place: r.business.name, kin: k.speciesName })}</p>
        </>
      ) : (
        <>
          <p className="t-badge text-yellow">{k.reachedMax ? t("Fully grown!") : k.levelAfter > k.levelBefore ? t("It grew a level!") : t("A little closer")}</p>
          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative mt-2">
            <KinArt artworkKey={art} size={210} title={k.speciesName} float />
          </motion.div>
          <h2 className="t-heading text-white">{k.speciesName}</h2>
        </>
      )}
      <div className="mt-5 w-full rounded-2xl bg-white/10 p-4 text-left">
        <div className="mb-2 flex items-center justify-between text-sm text-cream">
          <span className="font-display font-semibold">{t("Level {n} of {max}", { n: k.levelAfter, max: k.maxLevel })}</span>
        </div>
        <ProgressBar value={k.ratio} animateFrom={k.levelAfter > k.levelBefore ? 0 : k.ratioBefore} tone="teal" label={t("Kin level")} />
      </div>
      {k.reachedMax && <p className="mt-4 max-w-xs text-sm font-semibold text-yellow">{t("{kin} is fully grown. Your reward is ready!", { kin: k.speciesName })}</p>}
    </div>
  );
}

function EvolveStep({ r }: { r: CheckinSuccess }) {
  const t = useT();
  const k = r.kin!;
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"charge" | "flash" | "reveal">(reduce ? "reveal" : "charge");
  useEffect(() => {
    if (reduce) return;
    const t1 = setTimeout(() => setPhase("flash"), 1400);
    const t2 = setTimeout(() => setPhase("reveal"), 1750);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reduce]);
  return (
    <div className="flex flex-col items-center text-center">
      <p className="t-badge text-yellow">{phase === "reveal" ? t("Look at that!") : t("Something is happening…")}</p>
      <div className="relative mt-3 flex size-[240px] items-center justify-center">
        <div className="absolute inset-4 rounded-full bg-yellow/30 blur-3xl" aria-hidden />
        <AnimatePresence mode="wait">
          {phase !== "reveal" ? (
            <motion.div key="old" animate={{ scale: [1, 1.08, 0.96, 1.14, 1.02, 1.2], rotate: [0, -4, 4, -6, 6, 0], filter: ["brightness(1)", "brightness(1.6)", "brightness(1.2)", "brightness(2.2)", "brightness(1.6)", "brightness(4)"] }} transition={{ duration: 1.4 }} exit={{ opacity: 0, scale: 1.3 }}>
              <KinArt artworkKey={k.previousArtworkKey} size={220} />
            </motion.div>
          ) : (
            <motion.div key="new" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ scale: { type: "spring", stiffness: 220, damping: 13 }, opacity: { duration: 0.25 } }}>
              <KinArt artworkKey={k.artworkKey} size={230} title={k.stageName} float />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>{phase === "flash" && <motion.div className="absolute inset-[-60px] rounded-full bg-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} aria-hidden />}</AnimatePresence>
      </div>
      {phase === "reveal" && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="t-display text-white">{t("Your Kin evolved!")}</h2>
          <p className="mt-2 text-cream/85">
            <Rich text={t("{kin} became {form}")} parts={{ kin: k.speciesName, form: <span className="font-semibold text-yellow">{k.stageName}</span> }} />
          </p>
          <Confetti />
        </motion.div>
      )}
    </div>
  );
}

function UnlocksStep({ r }: { r: CheckinSuccess }) {
  const t = useT();
  const say = useSay();
  const items = [
    ...r.rewardsUnlocked.map((x) => ({ key: x.userRewardId, icon: <Gift className="size-5" />, tone: "bg-coral", title: x.title, sub: x.businessName ? t("A reward from {place}", { place: x.businessName }) : t("A reward for you"), href: "/rewards" })),
    ...r.badgesEarned.map((b) => ({ key: b.slug, icon: <Award className="size-5" />, tone: "bg-purple", title: say(b.name), sub: b.xpReward ? t("A new badge, +{n} XP", { n: b.xpReward }) : t("A new badge"), href: "/profile" })),
    ...r.questsCompleted.map((q) => ({ key: q.questId, icon: <ScrollText className="size-5" />, tone: "bg-teal", title: say(q.title), sub: t("Quest finished. Your prize is waiting."), href: "/quests" })),
  ];
  return (
    <div className="flex flex-col items-center text-center">
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }} className="flex size-20 items-center justify-center rounded-[26px] bg-yellow text-dark shadow-[0_4px_0_#c99a2e]">
        <Sparkles className="size-10" aria-hidden />
      </motion.div>
      <h2 className="t-display mt-4 text-white">{t("All yours!")}</h2>
      <ul className="mt-5 w-full space-y-2.5">
        {items.map((it, i) => (
          <motion.li key={it.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12 }}>
            <Link href={it.href} className="flex items-center gap-3 rounded-2xl bg-white p-3 text-left text-ink shadow-soft">
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-white ${it.tone}`}>{it.icon}</span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{it.title}</span>
                <span className="t-caption block">{it.sub}</span>
              </span>
            </Link>
          </motion.li>
        ))}
      </ul>
      {items.length > 0 && <Confetti />}
    </div>
  );
}

export function CheckinCelebration() {
  const t = useT();
  const { result, close } = useCelebration();
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [result]);
  if (!result) return null;
  const steps = stepsFor(result);
  const step = steps[i] ?? "checkin";
  const last = i >= steps.length - 1;
  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal
        aria-label={t("Check-in results")}
        className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[radial-gradient(circle_at_50%_20%,#4a3242_0%,#291D25_65%)] px-6 pb-8 pt-safe"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div className="mx-auto flex w-full max-w-sm items-center justify-center gap-1.5 pt-5" aria-hidden>
          {steps.map((s, k) => (
            <span key={s} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-yellow" : "w-3 bg-white/25"}`} />
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col py-6">
          <div className="my-auto">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -24 }} transition={{ duration: 0.28 }}>
              {step === "checkin" && <CheckinStep r={result} />}
              {step === "kin" && <KinStep r={result} />}
              {step === "evolve" && <EvolveStep r={result} />}
              {step === "unlocks" && <UnlocksStep r={result} />}
            </motion.div>
          </AnimatePresence>
          </div>
        </div>
        <div className="mx-auto w-full max-w-sm space-y-2">
          <Button size="lg" block onClick={() => (last ? close() : setI(i + 1))} autoFocus>
            {last ? t("Keep exploring") : t("Next")}
          </Button>
          {last && result.kin && (
            <Link href={`/kins/${result.kin.userKinId}`} onClick={close} className="block py-2 text-center text-sm font-semibold text-cream/80 underline-offset-4 hover:underline">
              {t("Look after {kin}", { kin: result.kin.speciesName })}
            </Link>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
