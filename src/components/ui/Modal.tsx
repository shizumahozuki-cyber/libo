"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n";

export function Modal({ open, onClose, title, children, className, hideClose }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode; className?: string; hideClose?: boolean }) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-dark/55 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal
            aria-label={title}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className={cn("relative w-full max-w-md rounded-sheet bg-surface p-6 shadow-lift outline-none", className)}
            initial={{ scale: 0.92, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            {!hideClose && (
              <button onClick={onClose} aria-label={t("Close")} className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
                <X className="size-5" />
              </button>
            )}
            {title && <h2 className="t-heading mb-3 pr-8">{title}</h2>}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmDialog({ open, title, body, confirmLabel = "Confirm", onConfirm, onCancel, loading, danger }: { open: boolean; title: string; body: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void; loading?: boolean; danger?: boolean }) {
  const t = useT();
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="t-body text-ink-soft">{body}</p>
      <div className="mt-6 flex gap-3">
        <Button variant="secondary" block onClick={onCancel}>{t("Cancel")}</Button>
        <Button variant={danger ? "danger" : "primary"} block onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
