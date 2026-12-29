"use client";
import { AnimatePresence, motion } from "motion/react";
import { create } from "zustand";
import { AlertTriangle, CircleCheck, Info } from "lucide-react";

type Tone = "success" | "error" | "info";
interface ToastItem { id: number; message: string; tone: Tone }
interface ToastState { items: ToastItem[]; push: (message: string, tone?: Tone) => void; dismiss: (id: number) => void }

let seq = 0;
export const useToasts = create<ToastState>((set, get) => ({
  items: [],
  push: (message, tone = "info") => {
    const id = ++seq;
    set({ items: [...get().items.slice(-2), { id, message, tone }] });
    setTimeout(() => get().dismiss(id), 4200);
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}));

export const toast = {
  success: (m: string) => useToasts.getState().push(m, "success"),
  error: (m: string) => useToasts.getState().push(m, "error"),
  info: (m: string) => useToasts.getState().push(m, "info"),
};

const ICON = { success: CircleCheck, error: AlertTriangle, info: Info };
const COLOR = { success: "text-teal", error: "text-danger-ink", info: "text-purple-ink" };

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 print:hidden z-[80] flex flex-col items-center gap-2 px-4 pt-safe">
      <AnimatePresence>
        {items.map((t) => {
          const I = ICON[t.tone];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ y: -30, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className="pointer-events-auto flex max-w-sm items-start gap-2.5 rounded-2xl bg-dark px-4 py-3 text-sm font-medium text-cream shadow-lift"
              role={t.tone === "error" ? "alert" : "status"}
            >
              <I className={`mt-0.5 size-4 shrink-0 ${COLOR[t.tone]}`} aria-hidden />
              {t.message}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
