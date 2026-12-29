"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, BarChart3, CalendarDays, ChartNoAxesColumn, CircleHelp, Gift, LayoutGrid, Printer, QrCode, ScanLine, ScrollText, Sparkles, Store, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Skeleton } from "@/components/ui/Skeleton";
import { msg, useT } from "@/i18n";
import { cn } from "@/lib/cn";
import { useActiveBusiness } from "./useActiveBusiness";

interface Item { href: string; label: string; icon: LucideIcon; about?: string }

/** What an owner opens every day. On a phone these are the bottom bar, with scanning in the middle. */
const DAILY: Item[] = [
  { href: "/business", label: msg("Home"), icon: Store },
  { href: "/business/report", label: msg("Your week"), icon: ChartNoAxesColumn },
  { href: "/business/redeem", label: msg("Scan"), icon: ScanLine },
  { href: "/business/rewards", label: msg("Rewards"), icon: Gift },
];
/** Things set up once and changed now and then. On a phone they live under "More". */
export const SETUP: Item[] = [
  { href: "/business/profile", label: msg("Photos and details"), icon: LayoutGrid, about: msg("Pictures, opening hours, menu and contact") },
  { href: "/business/kin", label: msg("Your Kin"), icon: Sparkles, about: msg("The companion customers raise at your place") },
  { href: "/business/poster", label: msg("Counter poster"), icon: Printer, about: msg("Print it and put it where people order") },
  { href: "/business/checkin-code", label: msg("Check-in code"), icon: QrCode, about: msg("For customers whose phone can't find its location") },
  { href: "/business/quests", label: msg("Quests"), icon: ScrollText, about: msg("Small challenges, like visiting three times this month") },
  { href: "/business/events", label: msg("Events"), icon: CalendarDays, about: msg("Live music, markets, anything with a date") },
  { href: "/business/analytics", label: msg("All numbers"), icon: BarChart3, about: msg("Every count, day by day") },
  { href: "/business/help", label: msg("Questions and answers"), icon: CircleHelp, about: msg("Costs, cheating, staff and results") },
];

const isOn = (path: string, href: string) => (href === "/business" ? path === href : path.startsWith(href));

export function BusinessShell({ children }: { children: React.ReactNode }) {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  const { list, all, active, select } = useActiveBusiness();
  const onRegister = path === "/business/register";
  useEffect(() => {
    if (list.isSuccess && all.length === 0 && !onRegister) router.replace("/business/register");
  }, [list.isSuccess, all.length, onRegister, router]);

  // Setting up a place is one task with its own full screen; menus would only be a way to get lost.
  if (onRegister) return <div className="min-h-dvh bg-cream">{children}</div>;

  const side = (items: Item[]) =>
    items.map(({ href, label, icon: I }) => (
      <Link key={href} href={href} aria-current={isOn(path, href) ? "page" : undefined} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 font-semibold", isOn(path, href) ? "bg-orange-soft text-orange-ink" : "text-ink-soft hover:bg-cream")}>
        <I className="size-5" aria-hidden /> {t(label)}
      </Link>
    ));
  const inMore = path.startsWith("/business/more") || SETUP.some((i) => isOn(path, i.href));

  return (
    <div className="min-h-dvh bg-cream print:bg-white lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-4 py-6 print:hidden lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Logo size={32} />
        <nav className="mt-6 space-y-1" aria-label={t("Business")}>{side(DAILY)}</nav>
        <nav className="mt-5 space-y-1 border-t border-line pt-5" aria-label={t("More")}>{side(SETUP)}</nav>
        <Link href="/map" className="mt-auto flex items-center gap-2 px-3 pt-6 text-sm font-semibold text-ink-soft"><ArrowLeft className="size-4" aria-hidden /> {t("Explorer app")}</Link>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 bg-cream/95 pt-safe backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <div className="lg:hidden"><Logo size={28} /></div>
            <div className="ml-auto flex min-w-0 items-center gap-2">
              {list.isPending ? <Skeleton className="h-10 w-40" /> : all.length > 1 ? (
                <select aria-label={t("Choose a place")} value={active?.id} onChange={(e) => select(e.target.value)} className="h-11 min-w-0 rounded-xl border-2 border-line bg-white px-3 text-sm font-semibold">
                  {all.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              ) : active ? <span className="truncate font-display font-semibold">{active.name}</span> : null}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-32 pt-3 lg:pb-10 print:max-w-none print:p-0">{children}</main>
      </div>
      <nav aria-label={t("Business")} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-safe print:hidden lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1">
          {[...DAILY, { href: "/business/more", label: t("More"), icon: LayoutGrid }].map(({ href, label, icon: I }) => {
            const on = href === "/business/more" ? inMore : isOn(path, href);
            const main = href === "/business/redeem";
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-end gap-1 pb-2 text-xs font-semibold", on ? "text-orange-ink" : "text-ink-soft")}>
                {main ? (
                  <span className="-mt-7 flex size-14 items-center justify-center rounded-full bg-orange text-dark shadow-press ring-4 ring-white"><I className="size-7" aria-hidden /></span>
                ) : (
                  <I className="size-6" strokeWidth={on ? 2.6 : 2} aria-hidden />
                )}
                {t(label)}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function NeedsBusiness({ children }: { children: (b: NonNullable<ReturnType<typeof useActiveBusiness>["active"]>) => React.ReactNode }) {
  const { active, list } = useActiveBusiness();
  if (list.isPending) return <Skeleton className="h-64" />;
  if (!active) return null;
  return <>{children(active)}</>;
}
