"use client";
import Link from "next/link";
import { useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Logo } from "@/components/Logo";
import { KinArt } from "@/features/kins/art/KinArt";
import { api } from "@/lib/api";

export default function ForgotPage() {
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
      <h1 className="t-heading mt-2 text-center">Forgot your password?</h1>
      {sent ? (
        <p className="t-body mt-3 text-center text-ink-soft">If an account exists for <b>{email}</b>, a reset link is on its way. It expires in 1 hour.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <p className="t-body text-center text-ink-soft">Enter your email and we'll send you a link to reset it.</p>
          <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} icon={<Mail className="size-5" />} />
          {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
          <Button type="submit" size="lg" block loading={loading}>Send reset link</Button>
        </form>
      )}
      <Link href="/login" className="t-caption mt-auto pt-8 text-center font-semibold">Back to sign in</Link>
    </div>
  );
}
