import { Database } from "../../src/db/database";

const LOCAL_TEST_DATABASE_URL = "postgres://whisper:whisper@localhost:5432/whisper_room_test";

/** The test database from docker-compose.yml (CI runs its own), never the development one. */
export class TestDatabase {
  static readonly URL = process.env.TEST_DATABASE_URL ?? LOCAL_TEST_DATABASE_URL;

  static open(): Database {
    return Database.connect(TestDatabase.URL);
  }
}
