import { eq, sql } from "drizzle-orm";
import { Database } from "../src/db/database";
import { chats } from "../src/db/schema";

const LOCAL_TEST_DATABASE_URL = "postgres://whisper:whisper@localhost:5432/whisper_room_test";

/** The test database from docker-compose.yml (CI runs its own), never the development one. */
export class TestDatabase {
  static readonly URL = process.env.TEST_DATABASE_URL ?? LOCAL_TEST_DATABASE_URL;

  static open(): Database {
    return Database.connect(TestDatabase.URL);
  }

  /** Empties every table; participants go with their chats. */
  static async reset(database: Database): Promise<void> {
    await database.db.execute(sql`TRUNCATE chats CASCADE`);
  }

  /** Moves a chat into the past so it counts as expired, without waiting for its lifetime. */
  static async backdate(database: Database, chatId: string): Promise<void> {
    const hour = 60 * 60 * 1000;
    const createdAt = new Date(Date.now() - 2 * hour);
    const expiresAt = new Date(Date.now() - hour);
    await database.db.update(chats).set({ createdAt, expiresAt }).where(eq(chats.id, chatId));
  }
}
