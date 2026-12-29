"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { api } from "@/lib/api";
import { toast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

const REASONS = [
  { value: "INCORRECT_INFORMATION", label: "Incorrect information" },
  { value: "FAKE_BUSINESS", label: "Fake or closed business" },
  { value: "FRAUDULENT_REWARD", label: "Reward wasn't honoured" },
  { value: "INAPPROPRIATE_CONTENT", label: "Inappropriate content" },
  { value: "SPAM", label: "Spam" },
  { value: "ABUSE", label: "Abuse or harassment" },
  { value: "OTHER", label: "Something else" },
] as const;

export function ReportDialog({ open, onClose, targetType, targetId }: { open: boolean; onClose: () => void; targetType: "BUSINESS" | "USER" | "REVIEW" | "REWARD" | "EVENT"; targetId: string }) {
  const [reason, setReason] = useState<(typeof REASONS)[number]["value"] | null>(null);
  const [details, setDetails] = useState("");
  const send = useMutation({
    mutationFn: () => api("/api/reports", { body: { targetType, targetId, reason, details: details || undefined } }),
    onSuccess: () => {
      toast.success("Thanks — our team will take a look.");
      onClose();
      setReason(null);
      setDetails("");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <Modal open={open} onClose={onClose} title="Report a problem">
      <fieldset>
        <legend className="t-caption mb-3">What's wrong?</legend>
        <div className="flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button key={r.value} type="button" aria-pressed={reason === r.value} onClick={() => setReason(r.value)} className={cn("rounded-chip border-2 px-3 py-2 text-sm font-semibold", reason === r.value ? "border-dark bg-dark text-cream" : "border-line bg-white")}>
              {r.label}
            </button>
          ))}
        </div>
      </fieldset>
      <TextArea className="mt-4" label="Details (optional)" value={details} maxLength={1000} onChange={(e) => setDetails(e.target.value)} />
      <Button className="mt-5" block disabled={!reason} loading={send.isPending} onClick={() => send.mutate()}>Send report</Button>
    </Modal>
  );
}
