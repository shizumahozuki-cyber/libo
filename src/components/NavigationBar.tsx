"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Compass, Gift, Map, ScrollText, User } from "lucide-react";
import { msg, useT } from "@/i18n";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/map", label: msg("Map"), icon: Map },
  { href: "/explore", label: msg("Explore"), icon: Compass },
  { href: "/quests", label: msg("Quests"), icon: ScrollText },
  { href: "/rewards", label: msg("Rewards"), icon: Gift },
  { href: "/profile", label: msg("Profile"), icon: User },
] as const;

export function NavigationBar({ badges }: { badges?: Partial<Record<(typeof TABS)[number]["href"], number>> }) {
  const t = useT();
  const path = usePathname();
  return (
    <nav aria-label={t("Main menu")} className="fixed inset-x-0 bottom-0 z-30 pb-safe">
      <div className="mx-auto mb-2 flex max-w-md items-stretch justify-between gap-1 rounded-[26px] border border-white/60 bg-white/92 px-2 py-1.5 shadow-lift backdrop-blur-xl mx-3 sm:mx-auto">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(`${href}/`) || (href === "/profile" && ["/kins", "/friends", "/passport", "/leaderboard", "/settings", "/notifications"].some((p) => path.startsWith(p)));
          const count = badges?.[href];
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className="relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl">
              {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-2xl bg-orange-soft" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">
                <Icon className={cn("size-[22px] transition-colors", active ? "text-orange-ink" : "text-ink-soft")} strokeWidth={active ? 2.6 : 2} aria-hidden />
                {count ? <span className="absolute -right-2 -top-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-coral px-1 text-[11px] font-bold text-dark ring-2 ring-white">{count}</span> : null}
              </span>
              <span className={cn("relative text-xs font-semibold", active ? "text-orange-ink" : "text-ink-soft")}>{t(label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
