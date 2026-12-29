import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { route } from "@/server/http";
import { googleAuthUrl } from "@/server/adapters/oauth-google";
import { googleEnabled, isProd } from "@/server/env";
import { randomToken } from "@/server/crypto";
import { Errors } from "@/server/errors";

export const GET = route(async () => {
  if (!googleEnabled) throw Errors.notFound("Google sign-in");
  const state = randomToken(16);
  (await cookies()).set("libo_oauth_state", state, { httpOnly: true, sameSite: "lax", secure: isProd, maxAge: 600, path: "/" });
  return NextResponse.redirect(googleAuthUrl(state));
});
