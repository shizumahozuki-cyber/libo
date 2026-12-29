import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { route } from "@/server/http";
import { exchangeGoogleCode } from "@/server/adapters/oauth-google";
import { upsertOAuthUser } from "@/server/services/auth.service";
import { createSession } from "@/server/auth/session";
import { env } from "@/server/env";
import { safeEqual } from "@/server/crypto";

export const GET = route(async (req) => {
  const jar = await cookies();
  const expected = jar.get("libo_oauth_state")?.value;
  jar.delete("libo_oauth_state");
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  if (!expected || !code || !safeEqual(state, expected)) return NextResponse.redirect(`${env.APP_URL}/login?error=oauth`);
  const profile = await exchangeGoogleCode(code);
  if (!profile.emailVerified) return NextResponse.redirect(`${env.APP_URL}/login?error=unverified`);
  const user = await upsertOAuthUser("google", profile.sub, profile.email, profile.name);
  await createSession(user.id);
  return NextResponse.redirect(`${env.APP_URL}/onboarding`);
});
