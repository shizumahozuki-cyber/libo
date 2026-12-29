"use client";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "dark" | "teal" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-orange text-dark shadow-press hover:brightness-105 active:translate-y-[3px] active:shadow-none",
  teal: "bg-teal text-dark shadow-press-teal hover:brightness-105 active:translate-y-[3px] active:shadow-none",
  dark: "bg-dark text-cream shadow-press-dark active:translate-y-[3px] active:shadow-none",
  secondary: "bg-white text-ink border-2 border-line hover:border-orange/50 active:bg-cream",
  ghost: "bg-transparent text-ink hover:bg-ink/5",
  danger: "bg-[#c9363b] text-white hover:brightness-105",
};
const sizes: Record<Size, string> = {
  sm: "h-11 px-4 text-[15px] rounded-xl gap-1.5",
  md: "h-12 px-5 rounded-2xl gap-2",
  lg: "h-14 px-6 text-lg rounded-2xl gap-2.5",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, block, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "t-button relative inline-flex select-none items-center justify-center whitespace-nowrap transition-[transform,box-shadow,filter,background] duration-100 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:translate-y-0",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function IconButton({ label, className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn("inline-flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-soft transition active:scale-95", className)}
      {...rest}
    >
      {children}
    </button>
  );
}
