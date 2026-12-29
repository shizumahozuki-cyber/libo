"use client";
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useT } from "@/i18n";

export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

export function OfflineBanner() {
  const t = useT();
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-dark px-4 py-2 text-sm font-medium text-cream pt-safe">
      <WifiOff className="size-4" aria-hidden /> {t("You're offline. This is what we saved; check-ins wait until you're back.")}
    </div>
  );
}
