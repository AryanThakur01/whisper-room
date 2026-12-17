import { execFileSync } from "node:child_process";
import { TestDatabase } from "./test-database";

// --force applies changes without asking; fine for a database that only holds test data.
const PUSH_COMMAND = ["drizzle-kit", "push", "--force"];

/** Vitest global setup: makes the test database's tables match schema.ts, like `pnpm db:push`. */
export default function setup(): void {
  const env = { ...process.env, DATABASE_URL: TestDatabase.URL };
  execFileSync("pnpm", ["exec", ...PUSH_COMMAND], { env, stdio: "ignore" });
}
