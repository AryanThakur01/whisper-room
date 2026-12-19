import { config } from "./config";
import { Database } from "./db/database";
import { createRelayServer } from "./server";

const database = Database.connect(config.databaseUrl);
const { server, relay, expiry } = createRelayServer(database);
const stopExpiry = expiry.start();

server.listen(config.port, config.host, () => {
  console.log(`Relay listening on ${config.host ?? "every interface"}, port ${config.port}`);
});

/** Ctrl+C or a deploy: stop the expiry job, close connections and the HTTP server, then the database. */
async function shutDown(): Promise<void> {
  stopExpiry();
  await relay.close();
  await database.close();
  process.exit(0);
}

process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);
