import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";
import { TestDatabase } from "../../testing/test-database";

const database = TestDatabase.open();

afterAll(() => database.close());

async function setting(
  name: "statement_timeout" | "lock_timeout" | "idle_in_transaction_session_timeout",
) {
  const rows = await database.db.execute(sql.raw(`SHOW ${name}`));
  return rows[0]?.[name];
}

describe("Database", () => {
  it("reaches Postgres", async () => {
    expect(await database.isReachable()).toBe(true);
  });

  it("sets the safety timeouts on every connection", async () => {
    expect(await setting("statement_timeout")).toBe("5s");
    expect(await setting("lock_timeout")).toBe("3s");
    expect(await setting("idle_in_transaction_session_timeout")).toBe("10s");
  });

  it("reports an unreachable database once closed", async () => {
    const closed = TestDatabase.open();
    await closed.close();
    expect(await closed.isReachable()).toBe(false);
  });
});
