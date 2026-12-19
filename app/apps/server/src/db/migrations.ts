import { migrate } from "drizzle-orm/postgres-js/migrator";
import type { Database } from "./database";

/** The generated SQL in migrations/; each file runs once per database, in order, tracked by Drizzle. */
export class Migrations {
  static apply(database: Database, folder: string): Promise<void> {
    return migrate(database.db, { migrationsFolder: folder });
  }
}
