import { NextResponse } from "next/server";
import { NEXT_COOKIE } from "@/lib/next-stop";

/**
 * Where a counter poster leads. Signed-in people go straight to the check-in; new ones sign up
 * first and are then brought here, so nobody at the counter has to search for the café they're in.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(slug)) return NextResponse.redirect(new URL("/map", req.url));
  const stop = `/place/${slug}?checkin=1`;
  const res = NextResponse.redirect(new URL(stop, req.url));
  res.cookies.set(NEXT_COOKIE, encodeURIComponent(stop), { path: "/", maxAge: 3600, sameSite: "lax" });
  return res;
}
