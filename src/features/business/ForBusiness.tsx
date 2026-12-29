"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "@/components/ui/Button";
import { useT } from "@/i18n";
import { LangSwitch } from "@/i18n/LangSwitch";
import { Answers } from "./Answers";

/** The page to open in front of an owner: what LIBO is for them, then their questions, then their own place on the map. */
export function ForBusiness({ start }: { start: string }) {
  const t = useT();
  return (
    <main className="mx-auto min-h-dvh max-w-xl pb-32">
      <section className="relative overflow-hidden bg-orange px-5 pb-8 pt-4 text-dark pt-safe sm:rounded-b-sheet">
        <div className="mt-3 flex items-center justify-between"><Link href="/welcome" aria-label={t("Back")} className="flex size-12 items-center justify-center rounded-2xl bg-white/90"><ArrowLeft className="size-5" aria-hidden /></Link><LangSwitch onDark /></div>
        <h1 className="t-display mt-5 max-w-[15ch] text-[2.5rem]">{t("Turn first-timers into regulars")}</h1>
        <p className="mt-3 max-w-[34ch] text-[17px] font-medium leading-snug">{t("A little creature lives at your place. Customers raise it by visiting. When it's grown, they earn a reward from you.")}</p>
        <div className="mt-4 flex items-end justify-center" aria-hidden>
          <KinArt artworkKey="bigbrew-1" size={92} /><KinArt artworkKey="bigbrew-2" size={124} className="-ml-3" /><KinArt artworkKey="bigbrew-3" size={172} className="-ml-4" />
        </div>
      </section>
      <div className="px-5 pt-6"><Answers /></div>
      <div className="fixed inset-x-0 bottom-0 z-10 bg-cream/95 pb-safe backdrop-blur">
        <div className="mx-auto max-w-xl px-5 pb-4 pt-3"><Link href={start} className="block"><Button size="lg" block>{t("Put your place on the map")}</Button></Link></div>
      </div>
    </main>
  );
}
