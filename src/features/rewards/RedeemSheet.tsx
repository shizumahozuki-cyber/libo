"use client";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import type { EntitlementDTO } from "@/hooks/queries";
import { invalidateGameQueries } from "@/features/checkins/useCheckin";
import { useSay, useT } from "@/i18n";

interface Redemption { redemptionId: string; code: string; expiresAt: string; qrSvg: string; rewardTitle: string; businessName: string | null }

/**
 * Secure redemption: the server issues a single-use token (QR) + short code that
 * expires in 10 minutes. Staff verify it on their device; we poll for the result.
 * Generating a new code cancels the previous one, so screenshots can't be reused.
 */
export function RedeemSheet({ entitlement, onClose }: { entitlement: EntitlementDTO | null; onClose: () => void }) {
  const t = useT();
  const say = useSay();
  const qc = useQueryClient();
  const [red, setRed] = useState<Redemption | null>(null);
  const [now, setNow] = useState(Date.now());
  const start = useMutation({
    mutationFn: () => api<Redemption>(`/api/rewards/${entitlement!.id}/redeem`, { method: "POST" }),
    onSuccess: setRed,
  });
  useEffect(() => {
    if (!entitlement) setRed(null);
  }, [entitlement]);
  useEffect(() => {
    if (!red) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [red]);

  const status = useQuery({
    queryKey: ["redemption", red?.redemptionId],
    queryFn: () => api<{ status: string }>(`/api/redemptions/${red!.redemptionId}`),
    enabled: Boolean(red),
    refetchInterval: (q) => (q.state.data?.status === "PENDING" || !q.state.data ? 2500 : false),
  });
  const redeemed = status.data?.status === "REDEEMED";
  const expired = status.data?.status === "EXPIRED" || (red && new Date(red.expiresAt).getTime() < now && !redeemed);
  useEffect(() => {
    if (redeemed) invalidateGameQueries(qc);
  }, [redeemed, qc]);

  const secs = red ? Math.max(0, Math.floor((new Date(red.expiresAt).getTime() - now) / 1000)) : 0;
  const r = entitlement?.reward;
  return (
    <BottomSheet open={Boolean(entitlement)} onClose={onClose} title={r ? t("Use {title}", { title: r.title }) : t("Use your reward")}>
      {r && (
        <div className="px-5 pb-8 text-center">
          <p className="t-badge text-ink-soft">{r.business?.name}</p>
          <h2 className="t-heading mt-1">{r.title}</h2>
          {redeemed ? (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-8">
              <CheckCircle2 className="mx-auto size-20 text-teal" aria-hidden />
              <p className="t-heading mt-3">{t("Enjoy!")}</p>
              {r.resetsKin && r.kin && <p className="t-body mt-2 text-ink-soft">{t("{kin} finished its journey and is little again, ready to grow with you. Every journey stays in its record.", { kin: r.kin.name })}</p>}
              <Button className="mt-6" block onClick={onClose}>{t("Done")}</Button>
            </motion.div>
          ) : !red ? (
            <>
              <p className="t-body mx-auto mt-3 max-w-sm text-ink-soft">{t("Show this to the staff when you're ready to use it. The code works once and expires after 10 minutes.")}</p>
              {r.resetsKin && r.kin && <p className="mx-auto mt-3 max-w-sm rounded-2xl bg-yellow-soft p-3 text-sm font-medium text-[#7a5200]">{t("After this, {kin} is little again and you can raise it from the start. Every journey stays in its record.", { kin: r.kin.name })}</p>}
              <p className="t-caption mt-3">{say(r.terms)}</p>
              {start.error && <p role="alert" className="mt-3 text-sm font-medium text-danger-ink">{say(start.error.message)}</p>}
              <Button className="mt-5" size="lg" block loading={start.isPending} onClick={() => start.mutate()}>{t("I'm at the counter, show code")}</Button>
            </>
          ) : expired ? (
            <div className="py-6">
              <p className="t-subheading">{t("This code expired")}</p>
              <p className="t-caption mt-1">{t("No worries, your reward is still yours.")}</p>
              <Button className="mt-4" variant="secondary" onClick={() => start.mutate()} loading={start.isPending} icon={<RefreshCw className="size-4" />}>{t("Get a new code")}</Button>
            </div>
          ) : (
            <>
              <div className="mx-auto mt-5 w-56 rounded-3xl bg-white p-3 shadow-card ring-1 ring-line" aria-label={t("Redemption QR code")} role="img" dangerouslySetInnerHTML={{ __html: red.qrSvg }} />
              <p className="t-caption mt-4">{t("Or tell the staff this code")}</p>
              <p className="font-display text-4xl font-bold tracking-[0.3em]" aria-label={t("Code {code}", { code: red.code.split("").join(" ") })}>{red.code}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-chip bg-teal-soft px-3 py-1.5 text-sm font-semibold text-teal-ink">
                <ShieldCheck className="size-4" aria-hidden /> {t("Works once, for {time}", { time: `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` })}
              </p>
              <p className="t-caption mt-3">{t("Waiting for the staff to confirm…")}</p>
            </>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
