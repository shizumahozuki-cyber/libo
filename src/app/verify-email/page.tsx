"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CenteredScreen } from "@/components/CenteredScreen";
import { KinArt } from "@/features/kins/art/KinArt";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { useSay, useT } from "@/i18n";

function Verify() {
  const t = useT();
  const say = useSay();
  const token = useSearchParams().get("token");
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [problem, setProblem] = useState("");
  const ran = useRef(false);
  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (!token) {
      setState("error");
      setProblem("This link is incomplete. Ask for a new one from the sign-in page.");
      return;
    }
    api("/api/auth/verify", { body: { token } }).then(() => setState("done")).catch((e) => {
      setState("error");
      setProblem((e as Error).message);
    });
  }, [token]);
  return (
    <div className="text-center">
      <div className="flex justify-center"><KinArt artworkKey={state === "done" ? "maya-3" : "maya-1"} size={140} float /></div>
      <h1 className="t-heading mt-2">{state === "working" ? t("One moment…") : state === "done" ? t("Email confirmed!") : t("That link didn't work")}</h1>
      <p className="t-body mt-2 text-ink-soft">{state === "done" ? t("Your account is safe. Happy exploring!") : state === "error" ? say(problem) : ""}</p>
      {state !== "working" && <Link href="/" className="mt-6 block"><Button size="lg" block>{t("Continue")}</Button></Link>}
    </div>
  );
}

export default function VerifyPage() {
  return <CenteredScreen><Suspense><Verify /></Suspense></CenteredScreen>;
}
