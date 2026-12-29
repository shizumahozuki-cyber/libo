"use client";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Plus } from "lucide-react";
import { SETUP } from "@/features/business/BusinessShell";
import { Card } from "@/components/ui/Card";
import { useT } from "@/i18n";
import { LangSwitch } from "@/i18n/LangSwitch";

export default function MorePage() {
  const t = useT();
  return (
    <div className="mx-auto max-w-xl">
      <div className="flex items-center justify-between gap-3"><h1 className="t-display">{t("More")}</h1><LangSwitch /></div>
      <Card className="mt-4 divide-y divide-line px-1">
        {SETUP.map(({ href, label, about, icon: I }) => (
          <Link key={href} href={href} className="flex min-h-18 items-center gap-3.5 rounded-2xl px-3 py-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-orange-soft text-orange-ink"><I className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{t(label)}</span>{about && <span className="t-caption block">{t(about)}</span>}</span>
            <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden />
          </Link>
        ))}
      </Card>
      <Link href="/business/register" className="mt-4 flex min-h-13 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/20 font-semibold text-ink-soft"><Plus className="size-5" aria-hidden /> {t("Add another place")}</Link>
      <Link href="/map" className="mt-2 flex min-h-13 items-center justify-center gap-2 font-semibold text-ink-soft"><ArrowLeft className="size-5" aria-hidden /> {t("Back to the explorer app")}</Link>
    </div>
  );
}
