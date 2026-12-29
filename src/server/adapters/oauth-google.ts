import "server-only";
import { env, googleEnabled } from "../env";

/**
 * Google OAuth 2.0 authorization-code flow (OpenID Connect).
 * Requires GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET. Not exercised in tests (needs real credentials).
 */
export const GOOGLE_REDIRECT_PATH = "/api/auth/oauth/google/callback";

export function googleAuthUrl(state: string) {
  if (!googleEnabled) throw new Error("Google sign-in is not configured");
  const p = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: `${env.APP_URL}${GOOGLE_REDIRECT_PATH}`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

export async function exchangeGoogleCode(code: string): Promise<GoogleProfile> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID!,
      client_secret: env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: `${env.APP_URL}${GOOGLE_REDIRECT_PATH}`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) throw new Error("Google token exchange failed");
  const { access_token } = (await tokenRes.json()) as { access_token: string };
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!infoRes.ok) throw new Error("Google userinfo failed");
  const info = (await infoRes.json()) as { sub: string; email: string; email_verified: boolean; name?: string; picture?: string };
  return { sub: info.sub, email: info.email.toLowerCase(), emailVerified: info.email_verified, name: info.name ?? null, picture: info.picture ?? null };
}
