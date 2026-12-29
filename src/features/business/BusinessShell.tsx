"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BarChart3, CalendarDays, Gift, LayoutDashboard, QrCode, ScanLine, ScrollText, Sparkles, Store, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Skeleton } from "@/components/ui/Skeleton";
import { useActiveBusiness } from "./useActiveBusiness";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/business", label: "Dashboard", icon: LayoutDashboard },
  { href: "/business/redeem", label: "Redeem", icon: ScanLine },
  { href: "/business/checkin-code", label: "Check-in code", icon: QrCode },
  { href: "/business/profile", label: "Profile", icon: Store },
  { href: "/business/kin", label: "Kin", icon: Sparkles },
  { href: "/business/rewards", label: "Rewards", icon: Gift },
  { href: "/business/quests", label: "Quests", icon: ScrollText },
  { href: "/business/events", label: "Events", icon: CalendarDays },
  { href: "/business/analytics", label: "Analytics", icon: BarChart3 },
];

export function BusinessShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { list, all, active, select } = useActiveBusiness();
  const onRegister = path === "/business/register";
  useEffect(() => {
    if (list.isSuccess && all.length === 0 && !onRegister) router.replace("/business/register");
  }, [list.isSuccess, all.length, onRegister, router]);

  return (
    <div className="min-h-dvh bg-cream lg:flex">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-white px-4 py-6 lg:flex lg:sticky lg:top-0 lg:h-dvh">
        <Logo size={32} />
        <p className="t-badge mt-1 pl-1 text-teal-deep">for Business</p>
        <nav className="mt-6 space-y-1" aria-label="Business">
          {NAV.map(({ href, label, icon: I }) => {
            const on = href === "/business" ? path === href : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5 font-semibold", on ? "bg-orange-soft text-orange-deep" : "text-ink-soft hover:bg-cream")}>
                <I className="size-5" aria-hidden /> {label}
              </Link>
            );
          })}
        </nav>
        <Link href="/map" className="mt-auto flex items-center gap-2 px-3 text-sm font-semibold text-ink-soft"><ArrowLeft className="size-4" /> Explorer app</Link>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-line bg-cream/95 backdrop-blur pt-safe">
          <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
            <div className="lg:hidden"><Logo size={28} /></div>
            <div className="ml-auto flex items-center gap-2">
              {list.isPending ? <Skeleton className="h-10 w-40" /> : all.length > 1 ? (
                <select aria-label="Choose business" value={active?.id} onChange={(e) => select(e.target.value)} className="h-10 rounded-xl border-2 border-line bg-white px-3 text-sm font-semibold">
                  {all.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              ) : active ? <span className="font-display font-semibold">{active.name}</span> : null}
              <Link href="/business/register" className="rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-soft">+ Add</Link>
            </div>
          </div>
          {!onRegister && (
            <nav className="scrollbar-none mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 lg:hidden" aria-label="Business">
              {NAV.map(({ href, label }) => {
                const on = href === "/business" ? path === href : path.startsWith(href);
                return <Link key={href} href={href} className={cn("shrink-0 rounded-chip px-3.5 py-2 text-sm font-semibold", on ? "bg-dark text-cream" : "bg-white text-ink-soft")}>{label}</Link>;
              })}
            </nav>
          )}
        </header>
        <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      </div>
    </div>
  );
}

export function NeedsBusiness({ children }: { children: (b: NonNullable<ReturnType<typeof useActiveBusiness>["active"]>) => React.ReactNode }) {
  const { active, list } = useActiveBusiness();
  if (list.isPending) return <Skeleton className="h-64" />;
  if (!active) return null;
  return <>{children(active)}</>;
}
