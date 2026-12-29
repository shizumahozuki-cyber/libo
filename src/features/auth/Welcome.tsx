"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Store } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { KinArt } from "@/features/kins/art/KinArt";
import { useMeta } from "@/hooks/queries";
import { Rich, useSay, useT } from "@/i18n";
import { LangSwitch } from "@/i18n/LangSwitch";
import { api } from "@/lib/api";

const PARADE = ["maya-2", "bigbrew-2", "askal-2", "pawikan-2", "butiki-2"];

export function Welcome() {
  const t = useT();
  const say = useSay();
  const [splash, setSplash] = useState(true);
  const meta = useMeta();
  const router = useRouter();
  const [entering, setEntering] = useState<string | null>(null);
  useEffect(() => {
    const x = setTimeout(() => setSplash(false), 1100);
    return () => clearTimeout(x);
  }, []);
  const enter = async (account: "explorer" | "business" | "admin") => {
    setEntering(account);
    try {
      const r = await api<{ next: string }>("/api/auth/demo", { body: { account } });
      router.replace(r.next);
    } catch (e) {
      toast.error(say((e as Error).message));
      setEntering(null);
    }
  };
  const demo = meta.data?.demoMode;
  return (
    <>
      <AnimatePresence>
        {splash && (
          <motion.div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-orange" exit={{ opacity: 0 }} transition={{ duration: 0.35 }} aria-hidden>
            <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}><KinArt artworkKey="bigbrew-1" size={150} /></motion.div>
            <p className="t-display mt-2 text-white">LIBO</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-1 flex-col">
        <div className="flex items-center justify-between pt-6"><Logo /><LangSwitch /></div>
        <div className="mt-6 flex h-44 items-end justify-center">
          {PARADE.map((k, i) => (
            <motion.div key={k} className="-mx-3 shrink-0" style={{ marginBottom: i % 2 ? 24 : 0, zIndex: i === 1 ? 2 : 1 }} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.05 + i * 0.07, type: "spring", stiffness: 220, damping: 16 }}>
              <KinArt artworkKey={k} size={i === 1 ? 128 : 88} float />
            </motion.div>
          ))}
        </div>
        <h1 className="t-display mt-5 text-[2.6rem]"><Rich text={t("Explore.{br}{collect} Evolve.")} parts={{ br: <br />, collect: <span className="text-orange">{t("Collect.")}</span> }} /></h1>
        <p className="t-body mt-3 text-ink-soft">{t("Check in at local places, raise the Kins that live there, and earn real rewards.")}</p>
        <div className="mt-auto pt-7">
          {demo ? (
            <>
              <p className="mb-2.5 font-display text-lg font-semibold">{t("Try it as")}</p>
              <div className="grid grid-cols-2 gap-3">
                {([["explorer", t("a customer"), "askal-2"], ["business", t("a café owner"), "bigbrew-3"]] as const).map(([who, label, art]) => (
                  <button key={who} type="button" disabled={entering !== null} onClick={() => enter(who)} className="flex flex-col items-center rounded-card bg-white px-3 pb-4 pt-3 shadow-card transition active:scale-[0.97] disabled:opacity-70">
                    <span className="relative"><KinArt artworkKey={art} size={104} className={entering === who ? "opacity-40" : undefined} />{entering === who && <Loader2 className="absolute inset-0 m-auto size-8 animate-spin text-orange-ink" aria-hidden />}</span>
                    <span className="mt-1 font-display text-lg font-semibold leading-tight">{label}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 text-[15px] font-semibold text-orange-ink">
                <Link href="/signup" className="inline-flex min-h-12 items-center">{t("Create an account")}</Link>
                <Link href="/login" className="inline-flex min-h-12 items-center">{t("Sign in")}</Link>
                <button type="button" disabled={entering !== null} onClick={() => enter("admin")} className="inline-flex min-h-12 items-center text-ink-soft">{t("LIBO staff")}</button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <Link href="/signup" className="block"><Button size="lg" block>{t("Start exploring")}</Button></Link>
              <Link href="/login" className="block"><Button size="lg" variant="secondary" block>{t("I already have an account")}</Button></Link>
            </div>
          )}
          <Link href="/for-business" className="mt-1 flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-orange-soft font-semibold text-orange-ink"><Store className="size-5" aria-hidden /> {t("Own a café or shop?")}</Link>
        </div>
      </div>
    </>
  );
}
