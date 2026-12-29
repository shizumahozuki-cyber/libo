import { cn } from "@/lib/cn";

export function Card({ className, as: As = "div", ...rest }: React.HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" | "li" }) {
  return <As className={cn("rounded-card bg-surface shadow-card", className)} {...rest} />;
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3 px-1">
      <div>
        <h2 className="t-subheading">{title}</h2>
        {subtitle && <p className="t-caption">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
