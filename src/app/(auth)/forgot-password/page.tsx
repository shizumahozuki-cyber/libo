"use client";
import Link from "next/link";
import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Logo } from "@/components/Logo";
import { KinArt } from "@/features/kins/art/KinArt";
import { api } from "@/lib/api";
import { Rich, useSay, useT } from "@/i18n";

export default function ForgotPage() {
  const t = useT();
  const say = useSay();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("/api/auth/forgot", { body: { email } });
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="flex flex-1 flex-col">
      <Link href="/welcome" className="pt-6"><Logo size={34} /></Link>
      <div className="mt-8 flex justify-center"><KinArt artworkKey="askal-1" size={110} float /></div>
      <h1 className="t-heading mt-2 text-center">{t("Forgot your password?")}</h1>
      {sent ? (
        <p className="t-body mt-3 text-center text-ink-soft"><Rich text={t("If {email} has an account, a link is on its way. It works for one hour.")} parts={{ email: <b>{email}</b> }} /></p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <p className="t-body text-center text-ink-soft">{t("Enter your email and we'll send you a link to reset it.")}</p>
          <Field label={t("Email")} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} icon={<Mail className="size-5" />} />
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{say(error)}</p>}
          <Button type="submit" size="lg" block loading={loading}>{t("Send me the link")}</Button>
        </form>
      )}
      <Link href="/login" className="mt-auto flex min-h-11 items-center justify-center pt-8 text-[15px] font-semibold text-orange-ink">{t("Back to sign in")}</Link>
    </div>
  );
}
