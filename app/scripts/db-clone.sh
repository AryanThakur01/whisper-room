#!/usr/bin/env bash
# Replaces the local Docker database with a copy of another database.
# Usage: pnpm db:clone <source-database-url>
# For Supabase, use the session pooler URL (Connect → Session pooler, port 5432).
set -euo pipefail

SOURCE_URL="${1:-}"
LOCAL_USER="whisper"
LOCAL_DB="whisper_room"

if [[ -z "$SOURCE_URL" ]]; then
  echo "Usage: pnpm db:clone <source-database-url>" >&2
  echo "For Supabase, use the session pooler URL (port 5432)." >&2
  exit 1
fi

# Only our schemas (app tables and migration history), without the host's owners and grants.
DUMP_OPTIONS=(--schema=public --schema=drizzle --no-owner --no-privileges)
RESTORE_OPTIONS=(--quiet --output /dev/null --set ON_ERROR_STOP=1 --username "$LOCAL_USER" --dbname "$LOCAL_DB")
RESET_OPTIONS=(--username "$LOCAL_USER" --dbname postgres --quiet --command)
EMPTY_OPTIONS=(--username "$LOCAL_USER" --dbname "$LOCAL_DB" --quiet --command)

# Both tools run inside the container, so nothing extra is needed on the host.
in_container() {
  docker compose exec -T postgres "$@"
}

echo "Checking the source database..."
in_container pg_dump --schema-only "${DUMP_OPTIONS[@]}" "$SOURCE_URL" >/dev/null

echo "Recreating local $LOCAL_DB..."
in_container psql "${RESET_OPTIONS[@]}" "DROP DATABASE IF EXISTS $LOCAL_DB WITH (FORCE)"
in_container psql "${RESET_OPTIONS[@]}" "CREATE DATABASE $LOCAL_DB"
# The dump brings its own public schema, so drop the empty one every new database has.
in_container psql "${EMPTY_OPTIONS[@]}" "DROP SCHEMA public"

echo "Copying the source into local $LOCAL_DB..."
in_container pg_dump "${DUMP_OPTIONS[@]}" "$SOURCE_URL" | in_container psql "${RESTORE_OPTIONS[@]}"
echo "Done: local $LOCAL_DB now matches the source."
