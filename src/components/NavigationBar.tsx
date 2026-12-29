"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Compass, Gift, Map, ScrollText, User } from "lucide-react";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/map", label: "Map", icon: Map },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/quests", label: "Quests", icon: ScrollText },
  { href: "/rewards", label: "Rewards", icon: Gift },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function NavigationBar({ badges }: { badges?: Partial<Record<(typeof TABS)[number]["href"], number>> }) {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 pb-safe">
      <div className="mx-auto mb-2 flex max-w-md items-stretch justify-between gap-1 rounded-[26px] border border-white/60 bg-white/92 px-2 py-1.5 shadow-lift backdrop-blur-xl mx-3 sm:mx-auto">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`) || (href === "/profile" && ["/kins", "/passport", "/leaderboard", "/settings", "/notifications"].some((p) => path.startsWith(p)));
          const count = badges?.[href];
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className="relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl">
              {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-2xl bg-orange-soft" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">
                <Icon className={cn("size-[22px] transition-colors", active ? "text-orange-deep" : "text-ink-soft")} strokeWidth={active ? 2.6 : 2} aria-hidden />
                {count ? <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white ring-2 ring-white">{count}</span> : null}
              </span>
              <span className={cn("relative text-[11px] font-semibold", active ? "text-orange-deep" : "text-ink-soft")}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
