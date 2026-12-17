const DEFAULT_PORT = 8080;

// The Docker database from app/docker-compose.yml, used when DATABASE_URL isn't set.
const LOCAL_DATABASE_URL = "postgres://whisper:whisper@localhost:5432/whisper_room";

/** Server settings, read from environment variables (technical design section 9.6). */
export const config = {
  port: Number(process.env.PORT ?? DEFAULT_PORT),
  databaseUrl: process.env.DATABASE_URL ?? LOCAL_DATABASE_URL,
};
