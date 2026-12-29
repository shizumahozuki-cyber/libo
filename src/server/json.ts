import type { Prisma } from "@prisma/client";

/** Serialise a plain, schema-validated value for a Prisma Json column (drops undefined). */
export function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
