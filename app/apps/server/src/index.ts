import { config } from "./config";
import { Database } from "./db/database";
import { createRelayServer } from "./server";

const database = Database.connect(config.databaseUrl);
const { server, relay } = createRelayServer(database);

server.listen(config.port, () => {
  console.log(`Relay listening on port ${config.port}`);
});

/** Ctrl+C or a deploy: close connections and the HTTP server, then the database. */
async function shutDown(): Promise<void> {
  await relay.close();
  await database.close();
  process.exit(0);
}

process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);
