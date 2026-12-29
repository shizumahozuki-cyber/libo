import "server-only";
import bcrypt from "bcryptjs";
import { z } from "zod";

const COST = 12;

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "That password is too long.")
  .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), "Mix letters and numbers.");

export const hashPassword = (plain: string) => bcrypt.hash(plain, COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

// Constant-ish time for unknown users: compare against a real hash.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5b6Xc5w6m6c0x1Q0sQK7G1yQ0bq7H5e";
export const burnPasswordCheck = (plain: string) => bcrypt.compare(plain, DUMMY_HASH).catch(() => false);
