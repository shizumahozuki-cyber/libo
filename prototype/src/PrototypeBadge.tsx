import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Footprints, HandCoins, MapPinPlus, RotateCcw, Store, User, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { currentExplorer, getWorld, resetWorld, save } from "./mock/state";
import { confirmMyRedemption, friendWalksIn, hasOpenRedemption } from "./mock/backend";
import { toast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

/**
 * Prototype-only helper: a small tab on the left edge to switch between the explorer and
 * the business view (to play the whole redemption loop on one phone) and to reset the demo.
 */
export function PrototypeBadge() {
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const qc = useQueryClient();
  const path = useLocation().pathname;
  if (["/welcome", "/login", "/signup", "/onboarding", "/forgot-password", "/for-business", "/business/register"].includes(path)) return null;

  const switchTo = (session: string, to: string) => {
    getWorld().session = session;
    save();
    qc.clear();
    setOpen(false);
    nav(to, { replace: true });
  };

  return (
    <div className="fixed bottom-28 left-0 z-[90] flex flex-col-reverse items-start gap-2 print:hidden">
      {/* A slim tab on the edge of the screen, so it never covers a word. The part that can be tapped is wider. */}
      <button onClick={() => setOpen(!open)} aria-label="Prototype menu" aria-expanded={open} className="flex h-14 min-w-6 items-center">
        <span className={cn("flex h-12 items-center justify-center rounded-r-xl bg-purple text-white shadow-soft", open ? "w-9" : "w-2")}>{open && <X className="size-5" />}</span>
      </button>
      {open && (
        <div className="ml-2 w-56 rounded-2xl bg-white p-2 text-sm shadow-lift">
          <p className="t-badge px-2 py-1 text-purple-ink">Prototype</p>
          <button onClick={() => switchTo("jade", "/map")} className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left font-semibold hover:bg-cream"><User className="size-4" /> Explorer view (Jade)</button>
          {hasOpenRedemption() && (
            <button onClick={() => { confirmMyRedemption(); void qc.invalidateQueries(); setOpen(false); }} className="flex w-full items-center gap-2 rounded-xl bg-yellow-soft px-2 py-2.5 text-left font-semibold"><HandCoins className="size-4 shrink-0" /> The café scanned my code on another phone</button>
          )}
          {Boolean(currentExplorer()?.friends.length) && (
            <button onClick={() => { const news = friendWalksIn(); void qc.invalidateQueries(); setOpen(false); if (news) toast.success(news); }} className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left font-semibold hover:bg-cream"><Footprints className="size-4 shrink-0" /> A friend walks into the café</button>
          )}
          <button onClick={() => switchTo("business", "/business/redeem")} className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left font-semibold hover:bg-cream"><Store className="size-4" /> Business view (Moonlight)</button>
          <button onClick={() => { setOpen(false); nav("/for-business"); }} className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left font-semibold hover:bg-cream"><MapPinPlus className="size-4" /> Pitch: set up a new café</button>
          <button
            onClick={() => {
              if (!confirm("Reset all prototype progress back to the demo start?")) return;
              resetWorld();
              qc.clear();
              try { localStorage.removeItem("libo-cache-v1"); } catch {}
              window.location.assign("/welcome");
            }}
            className="flex w-full items-center gap-2 rounded-xl px-2 py-2.5 text-left font-semibold text-danger-ink hover:bg-cream"
          >
            <RotateCcw className="size-4" /> Reset demo
          </button>
        </div>
      )}
    </div>
  );
}
