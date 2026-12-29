"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Keyboard, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { NeedsBusiness } from "@/features/business/BusinessShell";
import { CodeScanner } from "@/features/scan/CodeScanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { api } from "@/lib/api";
import { readScan } from "@/lib/scan";
import { useT } from "@/i18n";

interface Verified { rewardTitle: string; explorer: string; kinReset: { name: string; cycle: number } | null }

export default function RedeemPage() {
  return <NeedsBusiness>{(b) => <Desk id={b.id} />}</NeedsBusiness>;
}

/**
 * The counter. Staff do one thing here: point the phone at the customer's code. Codes are
 * single-use and expire after 10 minutes; the server's check is atomic, so two phones
 * scanning the same code cannot both succeed.
 */
function Desk({ id }: { id: string }) {
  const t = useT();
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [notOurs, setNotOurs] = useState(false);
  const verify = useMutation({
    mutationFn: (body: { code?: string; token?: string }) => api<Verified>(`/api/businesses/${id}/redemptions/verify`, { body }),
    onSuccess: () => {
      for (const k of ["biz-redemptions", "biz-analytics", "biz-report", "manage"]) void qc.invalidateQueries({ queryKey: [k, id] });
    },
  });
  const reset = () => { setCode(""); setNotOurs(false); verify.reset(); };
  const onScan = (text: string) => {
    const s = readScan(text);
    setNotOurs(false);
    if (s.kind === "redeem") verify.mutate({ token: s.token });
    else if (s.kind === "code") verify.mutate({ code: s.code });
    else setNotOurs(true);
  };

  if (verify.isSuccess) {
    const d = verify.data;
    return (
      <motion.div initial={{ scale: 0.94, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 26 }} className="mx-auto max-w-md">
        <Card className="p-6 text-center">
          <CheckCircle2 className="mx-auto size-20 text-teal" aria-hidden />
          <h1 className="t-heading mt-3">{t("Valid. Hand it over!")}</h1>
          <p className="mt-3 font-display text-2xl font-semibold">{d.rewardTitle}</p>
          <p className="t-body text-ink-soft">{t("for {name}", { name: d.explorer })}</p>
          {d.kinReset && <p className="mt-4 rounded-2xl bg-teal-soft p-3 text-sm font-medium text-teal-ink">{t("{kin} finished journey {n} and starts again from level 1, so {name} has a reason to come back.", { kin: d.kinReset.name, n: d.kinReset.cycle, name: d.explorer })}</p>}
          <Button className="mt-6" size="lg" block autoFocus onClick={reset}>{t("Next customer")}</Button>
        </Card>
      </motion.div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="t-display">{t("Scan a reward")}</h1>
      <p className="t-body mt-1 text-ink-soft">{t("Point at the code on your customer's phone.")}</p>
      <CodeScanner className="mt-4" onText={onScan} paused={verify.isPending || verify.isError} hint={verify.isPending ? t("Checking…") : t("Hold the code inside the frame")} />
      {(verify.isError || notOurs) && (
        <div role="alert" className="mt-3 flex items-start gap-2 rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger-ink">
          <XCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p className="flex-1">{verify.isError ? t(verify.error.message) : t("That isn't a reward code. Ask your customer to open the reward in LIBO.")}</p>
          <button onClick={reset} className="-my-2 -mr-1 min-h-11 px-2 font-semibold underline underline-offset-2">{t("Try again")}</button>
        </div>
      )}
      <form className="mt-5" onSubmit={(e) => { e.preventDefault(); verify.mutate({ code }); }}>
        <label htmlFor="code" className="mb-2 flex items-center gap-2 text-sm font-semibold"><Keyboard className="size-4 text-ink-soft" aria-hidden /> {t("Or type the 6 letters and numbers")}</label>
        <div className="flex gap-2">
          <input id="code" aria-label={t("Redemption code")} autoComplete="off" autoCapitalize="characters" value={code} maxLength={8} onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "")); if (verify.isError) verify.reset(); }} placeholder="••••••" className="h-14 min-w-0 flex-1 rounded-2xl border-2 border-line bg-white text-center font-display text-2xl tracking-[0.3em] outline-none focus:border-orange" />
          <Button type="submit" className="h-14" variant="dark" disabled={code.length < 6} loading={verify.isPending}>{t("Check")}</Button>
        </div>
      </form>
      <p className="t-caption mt-4 text-center">{t("Every code works once and only for 10 minutes. A screenshot won't work twice.")}</p>
    </div>
  );
}
