import { cn } from "@/lib/cn";

export function PageHeader({ title, subtitle, action, className }: { title: string; subtitle?: string; action?: React.ReactNode; className?: string }) {
  return (
    <header className={cn("mx-auto flex max-w-2xl items-end justify-between gap-3 px-4 pb-4 pt-6 pt-safe", className)}>
      <div>
        <h1 className="t-display">{title}</h1>
        {subtitle && <p className="t-body mt-1 text-ink-soft">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
