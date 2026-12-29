"use client";
import { BadgeCheck, ChartNoAxesColumn, Gift, HandCoins, ScanLine, type LucideIcon } from "lucide-react";
import { useT } from "@/i18n";
import type { WeekReport } from "@/lib/report";
import type { ManageDTO } from "./types";

/**
 * What every owner asks before saying yes, answered plainly. Each answer describes something LIBO
 * really does. With `mine`, it ends in the owner's own numbers, which persuade better than any promise.
 */
export function Answers({ mine }: { mine?: { place: ManageDTO; week?: WeekReport } }) {
  const t = useT();
  const live = mine?.place.rewards.filter((r) => r.isActive && r.inventory) ?? [];
  const given = live.reduce((s, r) => s + r.redeemedCount, 0);
  const most = live.reduce((s, r) => s + r.inventory!, 0);
  const refused = mine?.week?.refused.reduce((s, r) => s + r.count, 0) ?? 0;
  const items: { icon: LucideIcon; tone: string; q: string; a: string[]; proof?: string | false }[] = [
    {
      icon: Gift, tone: "bg-orange-soft text-orange-ink", q: t("Will I give away too much?"),
      a: [t("You choose the reward, how many visits it takes and the most you'll ever give."), t("When they're gone, LIBO stops by itself. You can pause it any time with one tap.")],
      proof: most > 0 && t("You've given {n} of at most {max} so far.", { n: given, max: most }),
    },
    {
      icon: ScanLine, tone: "bg-yellow-soft text-[#7a5200]", q: t("Is it more work for my staff?"),
      a: [t("Customers check in by themselves. There's nothing to stamp, sign or write down."), t("Staff only point a phone at a reward code and hand it over. It takes seconds and needs no training.")],
    },
    {
      icon: BadgeCheck, tone: "bg-teal-soft text-teal-ink", q: t("Can people cheat?"),
      a: [t("A check-in only counts when the phone is really at your place, and only once a day."), t("Every reward code works once and dies after 10 minutes, so a screenshot is worthless.")],
      proof: refused > 0 && t(refused === 1 ? "LIBO turned down {n} check-in here this week." : "LIBO turned down {n} check-ins here this week.", { n: refused }),
    },
    {
      icon: ChartNoAxesColumn, tone: "bg-purple-soft text-purple-ink", q: t("Does it really bring people?"),
      a: [t("You don't have to take our word for it. Every week you see how many people came, who was new and who came back."), t("If it isn't working for you, you'll be the first to know.")],
      proof: mine?.week && mine.week.visits > 0 && t(mine.week.visits === 1 ? "This week so far: {n} visit, {fresh} for the first time." : "This week so far: {n} visits, {fresh} for the first time.", { n: mine.week.visits, fresh: mine.week.newFaces }),
    },
    {
      icon: HandCoins, tone: "bg-cream-deep text-ink", q: t("What does LIBO cost?"),
      a: [t("A small fee to join, then a monthly fee. We'll go through the amounts with you before you decide.")],
    },
  ];
  return (
    <ul className="space-y-4">
      {items.map(({ icon: I, tone, q, a, proof }) => (
        <li key={q} className="rounded-card bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-3 font-display text-xl font-semibold leading-tight"><span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><I className="size-6" aria-hidden /></span>{q}</h2>
          {a.map((x) => <p key={x} className="mt-2.5 text-[15px] leading-relaxed">{x}</p>)}
          {proof && <p className="mt-3 flex items-center gap-2 rounded-2xl bg-cream px-3.5 py-2.5 text-[15px] font-semibold"><BadgeCheck className="size-5 shrink-0 text-teal-ink" aria-hidden /> {proof}</p>}
        </li>
      ))}
    </ul>
  );
}
