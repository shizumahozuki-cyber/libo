"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { CenteredScreen } from "@/components/CenteredScreen";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { useSay, useT } from "@/i18n";

function ResetForm() {
  const t = useT();
  const say = useSay();
  const token = useSearchParams().get("token") ?? "";
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("/api/auth/reset", { body: { token, password } });
      router.replace("/");
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="t-heading">{t("Choose a new password")}</h1>
      <Field label={t("New password")} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} icon={<Lock className="size-5" />} hint={t("At least 8 letters and numbers")} />
      {error && <p role="alert" className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger-ink">{say(error)}</p>}
      <Button type="submit" size="lg" block loading={loading} disabled={!token}>{t("Save password")}</Button>
      {!token && <p className="t-caption">{t("This link is incomplete. Ask for a new one from the sign-in page.")}</p>}
    </form>
  );
}

export default function ResetPage() {
  return <CenteredScreen><Suspense><ResetForm /></Suspense></CenteredScreen>;
}
