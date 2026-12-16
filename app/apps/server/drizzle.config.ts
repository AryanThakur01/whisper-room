import { defineConfig } from "drizzle-kit";

// The Docker database from app/docker-compose.yml, used when DATABASE_URL isn't set.
const LOCAL_DATABASE_URL = "postgres://whisper:whisper@localhost:5432/whisper_room";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? LOCAL_DATABASE_URL },
});
