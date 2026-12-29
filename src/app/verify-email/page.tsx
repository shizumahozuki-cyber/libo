"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CenteredScreen } from "@/components/CenteredScreen";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";

function Verify() {
  const token = useSearchParams().get("token");
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [msg, setMsg] = useState("");
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setState("error");
      setMsg("This link is missing its token.");
      return;
    }
    api("/api/auth/verify", { body: { token } }).then(() => setState("done")).catch((e) => {
      setState("error");
      setMsg((e as Error).message);
    });
  }, [token]);
  return (
    <div className="text-center">
      <div className="flex justify-center"><KinArt artworkKey={state === "done" ? "maya-3" : "maya-1"} size={140} float /></div>
      <h1 className="t-heading mt-2">{state === "working" ? "Verifying…" : state === "done" ? "Email verified!" : "Link didn't work"}</h1>
      <p className="t-body mt-2 text-ink-soft">{state === "done" ? "Your account is secured. Happy exploring!" : state === "error" ? msg : "One moment."}</p>
      {state !== "working" && <Link href="/" className="mt-6 block"><Button size="lg" block>Continue</Button></Link>}
    </div>
  );
}

export default function VerifyPage() {
  return <CenteredScreen><Suspense><Verify /></Suspense></CenteredScreen>;
}
