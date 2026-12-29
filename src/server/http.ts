import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodTypeAny, type output } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "./errors";
import { env } from "./env";

export type ApiErrorBody = { error: { code: string; message: string; details?: Record<string, unknown> } };

export function json<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json<ApiErrorBody>({ error: { code: err.code, message: err.message, details: err.details } }, { status: err.status });
  }
  if (err instanceof ZodError) {
    const fields = err.flatten().fieldErrors;
    const first = err.issues[0];
    return NextResponse.json<ApiErrorBody>(
      { error: { code: "INVALID", message: first ? `${first.path.join(".") || "Input"}: ${first.message}` : "Please check your input.", details: { fields } } },
      { status: 422 },
    );
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return NextResponse.json<ApiErrorBody>({ error: { code: "CONFLICT", message: "That already exists." } }, { status: 409 });
  }
  console.error("[api] unhandled error", err);
  return NextResponse.json<ApiErrorBody>({ error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." } }, { status: 500 });
}

/** Same-origin check for state-changing requests (defence in depth on top of SameSite cookies). */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients (tests, native apps) carry no Origin
  const allowed = new Set([new URL(env.APP_URL).origin, req.nextUrl.origin]);
  if (!allowed.has(origin)) throw new AppError("BAD_ORIGIN", "Request blocked.", 403);
}

type Ctx<P> = { params: Promise<P> };

/** Wrap a route handler: origin check + uniform error mapping. */
export function route<P = Record<string, string>>(handler: (req: NextRequest, ctx: { params: P }) => Promise<Response>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      assertSameOrigin(req);
      const params = ctx?.params ? await ctx.params : ({} as P);
      return await handler(req, { params });
    } catch (err) {
      return errorResponse(err);
    }
  };
}

export async function parseBody<S extends ZodTypeAny>(req: NextRequest, schema: S): Promise<output<S>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new AppError("INVALID", "We couldn't read that request.", 400);
  }
  return schema.parse(raw);
}

export function parseQuery<S extends ZodTypeAny>(req: NextRequest, schema: S): output<S> {
  return schema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));
}

export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
