"use client";
import { RefreshCw, WifiOff } from "lucide-react";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "./Button";
import { cn } from "@/lib/cn";
import { useOnline } from "@/components/OfflineBanner";

export function EmptyState({ title, body, action, art = "maya-1", className }: { title: string; body?: string; action?: React.ReactNode; art?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <KinArt artworkKey={art} size={120} float />
      <h3 className="t-subheading mt-2">{title}</h3>
      {body && <p className="t-caption mt-1 max-w-xs">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error?: unknown; onRetry?: () => void; className?: string }) {
  // Client-only signal (starts "online" so server and client render the same markup).
  const offline = !useOnline();
  const message = offline ? "You're offline. We'll show what we saved and catch up when you're back." : error instanceof Error && error.message ? error.message : "Oops — LIBO hit a bump in the road.";
  return (
    <div role="alert" className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      {offline ? <WifiOff className="size-10 text-ink-faint" aria-hidden /> : <KinArt artworkKey="askal-1" size={110} />}
      <h3 className="t-subheading mt-2">{offline ? "No connection" : "Something went sideways"}</h3>
      <p className="t-caption mt-1 max-w-xs">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry} icon={<RefreshCw className="size-4" />}>
          Try again
        </Button>
      )}
    </div>
  );
}
