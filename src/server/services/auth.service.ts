import "server-only";
import { z } from "zod";
import type { AuthTokenType } from "@prisma/client";
import { db } from "../db";
import { randomToken, sha256 } from "../crypto";
import { AppError } from "../errors";
import { burnPasswordCheck, hashPassword, passwordSchema, verifyPassword } from "../auth/password";
import { email as mailer } from "../adapters/email";
import { env } from "../env";
import { nameFromEmail } from "@/lib/format";
import { track } from "../adapters/analytics";
import { audit } from "./audit";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(254);

export const signupSchema = z.object({ email: emailSchema, password: passwordSchema, accountType: z.enum(["explorer", "business"]).default("explorer") }).strict();
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(128) }).strict();
export const forgotSchema = z.object({ email: emailSchema }).strict();
export const resetSchema = z.object({ token: z.string().min(20).max(200), password: passwordSchema }).strict();
export const verifySchema = z.object({ token: z.string().min(20).max(200) }).strict();

const TOKEN_TTL: Record<AuthTokenType, number> = { EMAIL_VERIFICATION: 48 * 3600_000, PASSWORD_RESET: 60 * 60_000 };

async function issueToken(userId: string, type: AuthTokenType) {
  const token = randomToken(32);
  await db.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } });
  await db.authToken.create({ data: { userId, type, tokenHash: sha256(token), expiresAt: new Date(Date.now() + TOKEN_TTL[type]) } });
  return token;
}

async function consumeToken(token: string, type: AuthTokenType) {
  const row = await db.authToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!row || row.type !== type || row.usedAt || row.expiresAt < new Date())
    throw new AppError("TOKEN_INVALID", "This link has expired or was already used. Request a new one.", 400);
  const used = await db.authToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (used.count !== 1) throw new AppError("TOKEN_INVALID", "This link was already used.", 400);
  return row.userId;
}

export async function sendVerificationEmail(userId: string, to: string) {
  const token = await issueToken(userId, "EMAIL_VERIFICATION");
  await mailer.send({
    to,
    subject: "Verify your LIBO account",
    text: `Welcome to LIBO, explorer!\n\nConfirm your email to start collecting Kins:\n${env.APP_URL}/verify-email?token=${token}\n\nThis link expires in 48 hours.`,
  });
}

/** Unique, readable username derived from the email local part. */
async function uniqueUsername(seed: string) {
  const base = seed.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 16) || "explorer";
  for (let i = 0; i < 20; i++) {
    const candidate = i === 0 ? base : `${base}${Math.floor(Math.random() * 9000 + 1000)}`;
    if (!(await db.profile.findUnique({ where: { username: candidate } }))) return candidate;
  }
  return `${base}${randomToken(4).toLowerCase()}`;
}

export async function signup(input: z.infer<typeof signupSchema>) {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError("EMAIL_TAKEN", "An account with this email already exists. Try signing in.", 409);
  const passwordHash = await hashPassword(input.password);
  const localPart = input.email.split("@")[0] ?? "explorer";
  const user = await db.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: input.accountType === "business" ? "BUSINESS_OWNER" : "USER",
      profile: { create: { username: await uniqueUsername(localPart), displayName: nameFromEmail(input.email) } },
      collections: { create: { name: "Saved places", isDefault: true } },
    },
  });
  await sendVerificationEmail(user.id, user.email);
  track("signup_completed", { userId: user.id, properties: { accountType: input.accountType } });
  return user;
}

export async function login(input: z.infer<typeof loginSchema>) {
  const user = await db.user.findUnique({ where: { email: input.email } });
  if (!user?.passwordHash) {
    await burnPasswordCheck(input.password);
    throw new AppError("BAD_CREDENTIALS", "That email and password don't match.", 401);
  }
  if (!(await verifyPassword(input.password, user.passwordHash))) throw new AppError("BAD_CREDENTIALS", "That email and password don't match.", 401);
  if (user.suspendedAt) throw new AppError("SUSPENDED", "This account is suspended. Contact support@libo.app.", 403);
  return user;
}

export async function verifyEmail(token: string) {
  const userId = await consumeToken(token, "EMAIL_VERIFICATION");
  await db.user.update({ where: { id: userId }, data: { emailVerified: new Date() } });
  return userId;
}

/** Always succeeds from the caller's view, so it can't be used to discover accounts. */
export async function requestPasswordReset(emailAddr: string) {
  const user = await db.user.findUnique({ where: { email: emailAddr } });
  if (!user) return;
  const token = await issueToken(user.id, "PASSWORD_RESET");
  await mailer.send({
    to: user.email,
    subject: "Reset your LIBO password",
    text: `Someone (hopefully you) asked to reset your LIBO password.\n\nReset it here: ${env.APP_URL}/reset-password?token=${token}\n\nThis link expires in 1 hour. If this wasn't you, you can ignore this email.`,
  });
}

export async function resetPassword(token: string, password: string) {
  const userId = await consumeToken(token, "PASSWORD_RESET");
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(password) } });
  // Sign out everywhere after a reset.
  await db.session.deleteMany({ where: { userId } });
  await audit({ actorId: userId, action: "auth.password_reset", entityType: "User", entityId: userId });
  return userId;
}

/** Find or create a user from a verified OAuth identity. */
export async function upsertOAuthUser(provider: string, providerAccountId: string, emailAddr: string, name: string | null) {
  const linked = await db.oAuthAccount.findUnique({ where: { provider_providerAccountId: { provider, providerAccountId } }, include: { user: true } });
  if (linked) return linked.user;
  const existing = await db.user.findUnique({ where: { email: emailAddr } });
  if (existing) {
    await db.oAuthAccount.create({ data: { userId: existing.id, provider, providerAccountId } });
    if (!existing.emailVerified) await db.user.update({ where: { id: existing.id }, data: { emailVerified: new Date() } });
    return existing;
  }
  const localPart = emailAddr.split("@")[0] ?? "explorer";
  const user = await db.user.create({
    data: {
      email: emailAddr,
      emailVerified: new Date(),
      profile: { create: { username: await uniqueUsername(localPart), displayName: (name ?? nameFromEmail(emailAddr)).slice(0, 30) } },
      collections: { create: { name: "Saved places", isDefault: true } },
      oauthAccounts: { create: { provider, providerAccountId } },
    },
  });
  track("signup_completed", { userId: user.id, properties: { provider } });
  return user;
}
