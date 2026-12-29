"use client";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n";
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-2xl", className)} aria-hidden />;
}
export function CardSkeleton() {
  const t = useT();
  return (
    <div className="rounded-card bg-white p-3 shadow-card" aria-busy aria-label={t("Loading")}>
      <Skeleton className="h-36 w-full" />
      <Skeleton className="mt-3 h-4 w-2/3" />
      <Skeleton className="mt-2 h-3 w-1/3" />
    </div>
  );
}
