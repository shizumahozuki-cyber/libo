"use client";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { KinArt } from "@/features/kins/art/KinArt";
import { useT } from "@/i18n";
import { AuthForm } from "./AuthForm";

/** Sign in and create account: the same screen, met by a different Kin. */
export function AuthScreen({ mode }: { mode: "login" | "signup" }) {
  const t = useT();
  const login = mode === "login";
  return (
    <div className="flex flex-1 flex-col">
      <Link href="/welcome" className="inline-flex min-h-11 items-center self-start pt-6"><Logo size={34} /></Link>
      <div className="mt-6 flex items-end gap-3">
        <KinArt artworkKey={login ? "bigbrew-2" : "maya-1"} size={92} className="-mb-1 shrink-0" />
        <div className="pb-2">
          <h1 className="t-heading">{login ? t("Welcome back") : t("Create your account")}</h1>
          <p className="t-caption">{login ? t("Your Kins missed you.") : t("Free for explorers, always.")}</p>
        </div>
      </div>
      <div className="mt-5"><Suspense><AuthForm mode={mode} /></Suspense></div>
      {!login && <p className="t-caption mt-5 text-center">{t("LIBO only uses your location while the app is open.")}</p>}
      <p className="mt-auto pt-8 text-center text-[15px] text-ink-soft">
        {login ? t("New to LIBO?") : t("Already have an account?")} <Link href={login ? "/signup" : "/login"} className="inline-flex min-h-11 items-center font-semibold text-orange-ink">{login ? t("Create an account") : t("Sign in")}</Link>
      </p>
    </div>
  );
}
