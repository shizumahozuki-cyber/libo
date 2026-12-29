"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Flashlight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useT } from "@/i18n";

type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type Reader = (v: HTMLVideoElement) => Promise<string | null>;

/** The phone's own reader where there is one (fast, most Androids), otherwise a small one written in JavaScript. */
async function makeReader(): Promise<Reader> {
  const Native = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): Detector; getSupportedFormats: () => Promise<string[]> } }).BarcodeDetector;
  if (Native && (await Native.getSupportedFormats().catch(() => [] as string[])).includes("qr_code")) {
    const d = new Native({ formats: ["qr_code"] });
    return async (v) => (await d.detect(v))[0]?.rawValue ?? null;
  }
  const { default: jsQR } = await import("jsqr");
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return async (v) => {
    const scale = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
    canvas.width = Math.round(v.videoWidth * scale);
    canvas.height = Math.round(v.videoHeight * scale);
    if (!canvas.width || !canvas.height) return null;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
  };
}

type State = "idle" | "starting" | "on" | "denied" | "none";

/**
 * Point the camera at a code. Calls `onText` once per code (the same code is ignored for 3 seconds),
 * and turns the camera off the moment it isn't needed: when paused, hidden or unmounted.
 */
export function CodeScanner({ onText, paused = false, hint, className }: { onText: (text: string) => void; paused?: boolean; hint?: string; className?: string }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<State>("idle");
  const [light, setLight] = useState<boolean | null>(null); // null = this camera has no light
  const wanted = useRef(false);
  const cb = useRef(onText);
  useEffect(() => {
    cb.current = onText;
  });

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((x) => x.stop());
    stream.current = null;
    setLight(null);
  }, []);

  const start = useCallback(async () => {
    wanted.current = true;
    if (!navigator.mediaDevices?.getUserMedia) return setState("none");
    setState("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      if (!wanted.current || !video.current) return s.getTracks().forEach((x) => x.stop());
      stream.current = s;
      video.current.srcObject = s;
      await video.current.play();
      const caps = s.getVideoTracks()[0]?.getCapabilities?.() as { torch?: boolean } | undefined;
      setLight(caps?.torch ? false : null);
      setState("on");
    } catch (e) {
      setState((e as DOMException).name === "NotAllowedError" ? "denied" : "none");
    }
  }, []);

  // If the camera was allowed before, open it straight away: staff should not have to tap twice.
  useEffect(() => {
    let live = true;
    navigator.permissions
      ?.query({ name: "camera" as PermissionName })
      .then((p) => live && p.state === "granted" && !stream.current && void start())
      .catch(() => {});
    return () => {
      live = false;
      wanted.current = false;
      stop();
    };
  }, [start, stop]);

  useEffect(() => {
    const vis = () => {
      if (document.hidden) stop();
      else if (wanted.current && !stream.current) void start();
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [start, stop]);

  useEffect(() => {
    if (state !== "on" || paused) return;
    let live = true;
    let last = { text: "", at: 0 };
    void makeReader().then(async (read) => {
      while (live) {
        const v = video.current;
        if (v && v.readyState >= 2) {
          const text = await read(v).catch(() => null);
          if (live && text && (text !== last.text || Date.now() - last.at > 3000)) {
            last = { text, at: Date.now() };
            cb.current(text);
          }
        }
        await new Promise((r) => setTimeout(r, 140));
      }
    });
    return () => {
      live = false;
    };
  }, [state, paused]);

  const toggleLight = async () => {
    await stream.current?.getVideoTracks()[0]?.applyConstraints({ advanced: [{ torch: !light } as MediaTrackConstraintSet] }).catch(() => {});
    setLight(!light);
  };

  return (
    <div className={cn("relative aspect-square w-full overflow-hidden rounded-card bg-dark", className)}>
      <video ref={video} muted playsInline className={cn("size-full object-cover transition-opacity duration-300", state === "on" ? "opacity-100" : "opacity-0")} aria-label={t("Camera")} />
      {state === "on" ? (
        <>
          <div className="pointer-events-none absolute inset-[14%]" aria-hidden>
            {["left-0 top-0 rounded-tl-3xl border-l-[5px] border-t-[5px]", "right-0 top-0 rounded-tr-3xl border-r-[5px] border-t-[5px]", "bottom-0 left-0 rounded-bl-3xl border-b-[5px] border-l-[5px]", "bottom-0 right-0 rounded-br-3xl border-b-[5px] border-r-[5px]"].map((c) => (
              <span key={c} className={cn("absolute size-12 border-yellow", c)} />
            ))}
            {!paused && <span className="absolute inset-x-4 top-1/2 h-0.5 rounded-full bg-yellow/80 motion-safe:animate-[scan-line_2.2s_ease-in-out_infinite]" />}
          </div>
          {hint && <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-chip bg-dark/75 px-3.5 py-1.5 text-sm font-semibold text-cream">{hint}</p>}
          {light !== null && (
            <button onClick={toggleLight} aria-pressed={light} aria-label={t("Light")} className={cn("absolute right-3 top-3 flex size-11 items-center justify-center rounded-full", light ? "bg-yellow text-dark" : "bg-dark/70 text-cream")}>
              <Flashlight className="size-5" aria-hidden />
            </button>
          )}
        </>
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center text-cream">
          {state === "denied" || state === "none" ? <CameraOff className="size-10 text-cream/70" aria-hidden /> : <Camera className="size-10 text-yellow" aria-hidden />}
          {state === "denied" ? (
            <p className="text-sm">{t("The camera is blocked for LIBO. Allow it in your phone's settings, or type the code below.")}</p>
          ) : state === "none" ? (
            <p className="text-sm">{t("No camera found here. Type the code below instead.")}</p>
          ) : (
            <Button loading={state === "starting"} onClick={start}>{t("Open the camera")}</Button>
          )}
        </div>
      )}
    </div>
  );
}
