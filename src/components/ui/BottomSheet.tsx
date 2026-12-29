"use client";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Mobile bottom sheet (centered dialog on wide screens). Drag down or press Esc to close.
 * `modal={false}` keeps the page behind interactive (used on the map).
 */
export function BottomSheet({ open, onClose, children, title, modal = true, className }: { open: boolean; onClose: () => void; children: React.ReactNode; title?: string; modal?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.activeElement as HTMLElement | null;
    if (modal) ref.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      if (modal) prev?.focus?.();
    };
  }, [open, onClose, modal]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {modal && <motion.div className="fixed inset-0 z-40 bg-dark/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden />}
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal={modal || undefined}
            aria-label={title}
            tabIndex={-1}
            className={cn(
              "fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-sheet bg-surface pb-safe shadow-lift outline-none sm:bottom-6 sm:rounded-sheet",
              className,
            )}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag={reduce ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={onDragEnd}
          >
            <div className="sticky top-0 z-10 flex justify-center bg-surface/95 pb-1 pt-2.5 backdrop-blur">
              <span className="h-1.5 w-11 rounded-full bg-ink/15" aria-hidden />
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
