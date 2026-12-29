"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Store, Compass } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { api, ApiError } from "@/lib/api";
import { useMeta } from "@/hooks/queries";
import { cn } from "@/lib/cn";
import { takeNextStop } from "@/lib/next-stop";
import { useSay, useT } from "@/i18n";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const t = useT();
  const say = useSay();
  const router = useRouter();
  const meta = useMeta();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"explorer" | "business">(useSearchParams().get("as") === "business" ? "business" : "explorer");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await api<{ next: string }>(`/api/auth/${mode}`, { body: mode === "signup" ? { email, password, accountType } : { email, password } });
      // Navigate only: a router.refresh() here races the navigation, and on a slow connection it can land
      // last and leave the person on this form after their account was already created. The button keeps
      // its spinner until the next page appears, so nobody is tempted to submit twice.
      router.replace(res.next === "/map" ? (takeNextStop() ?? res.next) : res.next);
    } catch (err) {
      setLoading(false);
      if (err instanceof ApiError) {
        const fields = (err.details?.fields ?? {}) as Record<string, string[]>;
        setFieldErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, say(v[0] ?? "")])));
        if (!Object.keys(fields).length) setError(say(err.message));
      } else setError(t("Something went wrong. Please try again."));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {mode === "signup" && (
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">{t("I'm joining as")}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([["explorer", t("Explorer"), Compass], ["business", t("Café or shop"), Store]] as const).map(([v, l, I]) => (
              <button type="button" key={v} aria-pressed={accountType === v} onClick={() => setAccountType(v)} className={cn("flex items-center justify-center gap-2 rounded-2xl border-2 py-3 font-display font-semibold transition", accountType === v ? "border-orange bg-orange-soft text-orange-ink" : "border-line bg-white")}>
                <I className="size-5" aria-hidden /> {l}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <Field label={t("Email")} type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} icon={<Mail className="size-5" />} error={fieldErrors.email} placeholder="you@email.com" />
      <Field
        label={t("Password")}
        type="password"
        autoComplete={mode === "signup" ? "new-password" : "current-password"}
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        icon={<Lock className="size-5" />}
        error={fieldErrors.password}
        hint={mode === "signup" ? t("At least 8 letters and numbers") : undefined}
      />
      {mode === "login" && <Link href="/forgot-password" className="-my-2 ml-auto flex min-h-11 w-fit items-center text-sm font-semibold text-orange-ink">{t("Forgot password?")}</Link>}
      {error && <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger-ink">{error}</p>}
      <Button type="submit" size="lg" block loading={loading}>{mode === "signup" ? t("Create account") : t("Sign in")}</Button>
      {(meta.data?.auth.google || meta.data?.auth.apple) && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-ink-faint"><span className="h-px flex-1 bg-line" />{t("or")}<span className="h-px flex-1 bg-line" /></div>
          {meta.data?.auth.google && (
            <a href="/api/auth/oauth/google" className="flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-line bg-white font-display font-semibold">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              {t("Continue with Google")}
            </a>
          )}
        </div>
      )}
    </form>
  );
}
