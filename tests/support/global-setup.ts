import { execSync } from "node:child_process";

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://libo:libo@localhost:5432/libo_test?schema=public";

/** Apply migrations to the dedicated test database. Tests create uniquely named fixtures, so no wipe is needed. */
export default function setup() {
  if (!/test/.test(TEST_DATABASE_URL)) throw new Error("Refusing to run integration tests against a non-test database");
  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL }, stdio: "pipe" });
}
