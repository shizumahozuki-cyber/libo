"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import { msg, useSay, useT } from "@/i18n";

const REASONS = [
  { value: "INCORRECT_INFORMATION", label: msg("The information is wrong") },
  { value: "FAKE_BUSINESS", label: msg("It's closed or doesn't exist") },
  { value: "FRAUDULENT_REWARD", label: msg("They didn't give my reward") },
  { value: "INAPPROPRIATE_CONTENT", label: msg("Something offensive") },
  { value: "SPAM", label: msg("Spam") },
  { value: "ABUSE", label: msg("Someone was abusive") },
  { value: "OTHER", label: msg("Something else") },
] as const;

export function ReportDialog({ open, onClose, targetType, targetId }: { open: boolean; onClose: () => void; targetType: "BUSINESS" | "USER" | "REVIEW" | "REWARD" | "EVENT"; targetId: string }) {
  const t = useT();
  const say = useSay();
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"] | null>(null);
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: () => api("/api/reports", { body: { targetType, targetId, reason, details: details || undefined } }),
    onSuccess: () => {
      toast.success(t("Thank you! We'll take a look."));
      onClose();
      setReason(null);
      setDetails("");
    },
    onError: (e) => toast.error(say(e.message)),
  });
  return (
    <Modal open={open} onClose={onClose} title={t("Report a problem")}>
      <fieldset>
        <legend className="t-caption mb-3">{t("What's wrong?")}</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button key={r.value} type="button" aria-pressed={reason === r.value} onClick={() => setReason(r.value)} className={cn("min-h-11 rounded-chip border-2 px-4 text-[15px] font-semibold", reason === r.value ? "border-dark bg-dark text-cream" : "border-line bg-white")}>
              {t(r.label)}
            </button>
          ))}
        </div>
      </fieldset>
      <TextArea className="mt-4" label={t("Details (optional)")} value={details} maxLength={1000} onChange={(e) => setDetails(e.target.value)} />
      <Button className="mt-5" block disabled={!reason} loading={send.isPending} onClick={() => send.mutate()}>{t("Send report")}</Button>
    </Modal>
  );
}
