import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TestDatabase } from "../../testing/test-database";
import { Database } from "./database";
import { Migrations } from "./migrations";

// A throwaway database next to the test one, so migrations start from nothing.
const SCRATCH_NAME = "whisper_room_migrate_test";
const FOLDER = fileURLToPath(new URL("../../migrations", import.meta.url));

const scratchUrl = () => {
  const url = new URL(TestDatabase.URL);
  url.pathname = `/${SCRATCH_NAME}`;
  return url.toString();
};

describe("Migrations", () => {
  const admin = postgres(TestDatabase.URL, { max: 1, onnotice: () => {} });
  let database: Database;

  beforeAll(async () => {
    await admin.unsafe(`DROP DATABASE IF EXISTS ${SCRATCH_NAME} WITH (FORCE)`);
    await admin.unsafe(`CREATE DATABASE ${SCRATCH_NAME}`);
    database = Database.connect(scratchUrl());
  });

  afterAll(async () => {
    await database.close();
    await admin.unsafe(`DROP DATABASE IF EXISTS ${SCRATCH_NAME} WITH (FORCE)`);
    await admin.end();
  });

  it("creates every table on an empty database", async () => {
    await Migrations.apply(database, FOLDER);
    const tables = await database.db.execute<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    expect(tables.map((row) => row.table_name).sort()).toEqual([
      "chats",
      "participants",
      "queued_messages",
    ]);
  });

  it("skips what already ran, so every deploy can run it safely", async () => {
    await Migrations.apply(database, FOLDER);
    const applied = await database.db.execute("SELECT id FROM drizzle.__drizzle_migrations");
    expect(applied).toHaveLength(1);
  });
});
