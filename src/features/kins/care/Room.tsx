import { cn } from "@/lib/cn";

/** Hour of the day in the Philippines, where the Kins live. */
const manilaHour = (now = new Date()) => (now.getUTCHours() + 8) % 24;
type Sky = "morning" | "day" | "sunset" | "night";
export const skyNow = (h = manilaHour()): Sky => (h >= 5 && h < 9 ? "morning" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 19 ? "sunset" : "night");
const SKY: Record<Sky, [string, string]> = { morning: ["#FFE1B0", "#BFE6F2"], day: ["#D6F1F7", "#8FD3EA"], sunset: ["#FFC36B", "#FF9A76"], night: ["#4B3F72", "#2E2752"] };

/** A small sunny room. The window shows the real time of day; during the amihan there's a kite outside. */
export function Room({ rug, kite, className, children }: { rug: string; kite?: boolean; className?: string; children: React.ReactNode }) {
  const sky = skyNow();
  const [low, high] = SKY[sky];
  return (
    <div className={cn("relative isolate overflow-hidden bg-[#FFE4C4]", className)}>
      <div className="absolute inset-0 -z-10 bg-[repeating-linear-gradient(90deg,#FFE9CF_0_28px,transparent_28px_56px)]" aria-hidden />
      <svg viewBox="0 0 120 130" className="absolute left-5 top-24 -z-10 w-24" aria-hidden suppressHydrationWarning>
        <defs>
          <linearGradient id="room-sky" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={low} /><stop offset="1" stopColor={high} /></linearGradient>
          <clipPath id="room-pane"><rect x="12" y="10" width="96" height="102" rx="14" /></clipPath>
        </defs>
        <rect x="4" y="2" width="112" height="118" rx="20" fill="#fff" />
        <g clipPath="url(#room-pane)">
          <rect x="12" y="10" width="96" height="102" fill="url(#room-sky)" />
          {sky === "night" ? (
            <g fill="#FFF4D6"><circle cx="80" cy="36" r="11" /><circle cx="85" cy="32" r="10" fill={high} /><circle cx="34" cy="30" r="1.8" /><circle cx="52" cy="52" r="1.5" /><circle cx="28" cy="66" r="1.4" /><circle cx="92" cy="70" r="1.7" /></g>
          ) : (
            <circle cx={sky === "morning" ? 36 : sky === "day" ? 82 : 60} cy={sky === "day" ? 34 : sky === "morning" ? 58 : 76} r="13" fill={sky === "sunset" ? "#FFE08A" : "#FFD166"} />
          )}
          {sky !== "night" && <path d="M20 52 q8 -10 18 -4 q8 -8 16 2 q8 2 4 8 H22 q-8 -2 -2 -6z" fill="#fff" opacity=".9" />}
          {kite && <g className="origin-center animate-float"><path d="M78 56 l10 10 -10 16 -10 -16z" fill="#FF7A5C" stroke="#291D25" strokeWidth="2.4" strokeLinejoin="round" /><path d="M78 82 q-6 6 0 12 t-4 12" fill="none" stroke="#291D25" strokeWidth="1.8" /></g>}
          <path d="M12 112 V96 q20 -12 46 -4 t50 -2 V112z" fill={sky === "night" ? "#3C5A56" : "#8CCB8E"} />
        </g>
        <path d="M60 10 V112 M12 62 H108" stroke="#fff" strokeWidth="6" />
        <rect x="0" y="116" width="120" height="12" rx="6" fill="#F2C48D" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 -z-10 h-[30%] bg-[#F3C38D]" aria-hidden />
      <div className="absolute inset-x-0 bottom-[30%] -z-10 h-2 bg-[#FFF4E2]" aria-hidden />
      <div className="absolute bottom-[7%] left-1/2 -z-10 h-[17%] w-[78%] -translate-x-1/2 rounded-[50%] opacity-60" style={{ background: rug }} aria-hidden />
      {children}
    </div>
  );
}
