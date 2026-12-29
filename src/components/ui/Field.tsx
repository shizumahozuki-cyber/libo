"use client";
import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field({ label, hint, error, icon, className, id, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label htmlFor={fid} className="mb-1.5 block text-sm font-semibold text-ink">{label}</label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint">{icon}</span>}
        <input
          ref={ref}
          id={fid}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined}
          className={cn(
            "h-13 w-full rounded-2xl border-2 bg-white px-4 text-[15px] text-ink outline-none transition placeholder:text-ink-faint focus:border-orange focus:ring-4 focus:ring-orange/15",
            icon && "pl-11",
            error ? "border-danger" : "border-line",
          )}
          {...rest}
        />
      </div>
      {error ? <p id={`${fid}-err`} className="mt-1.5 text-sm font-medium text-danger-ink">{error}</p> : hint ? <p id={`${fid}-hint`} className="t-caption mt-1.5">{hint}</p> : null}
    </div>
  );
});

export function TextArea({ label, error, className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <textarea id={id} aria-invalid={Boolean(error) || undefined} className={cn("min-h-24 w-full rounded-2xl border-2 bg-white px-4 py-3 text-[15px] outline-none focus:border-orange focus:ring-4 focus:ring-orange/15", error ? "border-danger" : "border-line")} {...rest} />
      {error && <p className="mt-1.5 text-sm font-medium text-danger-ink">{error}</p>}
    </div>
  );
}

export function Select({ label, children, className, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <select id={id} className="h-13 w-full rounded-2xl border-2 border-line bg-white px-4 text-[15px] outline-none focus:border-orange" {...rest}>{children}</select>
    </div>
  );
}

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className="block font-semibold leading-snug">{label}</label>
        {description && <p className="t-caption">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors", checked ? "bg-teal" : "bg-ink/15")}
      >
        <span className={cn("absolute left-1 top-1 size-6 rounded-full bg-white shadow transition-transform", checked && "translate-x-6")} />
      </button>
    </div>
  );
}
