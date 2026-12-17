import express, { type Express } from "express";
import type { Database } from "./db/database";

const HEALTHY = { status: "ok" };
const UNHEALTHY = { status: "unavailable" };

/** HTTP routes. The Socket.IO relay shares the same HTTP server (see relay/relay.ts). */
export function createApp(database: Database): Express {
  const app = express();
  app.disable("x-powered-by");

  // API spec section 2: healthy only when the database answers too.
  app.get("/healthz", async (_req, res) => {
    const reachable = await database.isReachable();
    res.status(reachable ? 200 : 503).json(reachable ? HEALTHY : UNHEALTHY);
  });

  return app;
}
