import { fileURLToPath } from "node:url";
import { config } from "./config";
import { Database } from "./db/database";
import { Migrations } from "./db/migrations";

// Next to dist/ in a deploy and next to src/ in development: the same migrations folder either way.
const MIGRATIONS_FOLDER = fileURLToPath(new URL("../migrations", import.meta.url));

/** Run on every deploy before the relay restarts, so new code never meets an old schema. */
const database = Database.connect(config.databaseUrl);
try {
  await Migrations.apply(database, MIGRATIONS_FOLDER);
  console.log("Migrations are up to date");
} finally {
  await database.close();
}
