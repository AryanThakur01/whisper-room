import postgres from "postgres";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

/** From phase 4 pending items: no query, lock wait or open transaction may hang. */
const SESSION_TIMEOUTS = {
  statement_timeout: 5_000,
  lock_timeout: 3_000,
  idle_in_transaction_session_timeout: 10_000,
};

/** The Postgres connection pool and the Drizzle query builder on top of it. */
export class Database {
  private constructor(
    private readonly client: postgres.Sql,
    readonly db: Db,
  ) {}

  static connect(url: string): Database {
    // Notices are informational ("already exists, skipping"); errors still throw as usual.
    const client = postgres(url, { connection: SESSION_TIMEOUTS, onnotice: () => {} });
    const db = drizzle(client, { schema });
    return new Database(client, db);
  }

  /** True when Postgres answers a trivial query; used by the health check. */
  async isReachable(): Promise<boolean> {
    try {
      await this.client`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  close(): Promise<void> {
    return this.client.end();
  }
}
