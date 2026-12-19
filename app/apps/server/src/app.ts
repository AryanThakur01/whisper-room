import express, { type Express } from "express";
import type { Lifetimes } from "./chats/lifetimes";
import type { Database } from "./db/database";

const HEALTHY = { status: "ok" };
const UNHEALTHY = { status: "unavailable" };

/** HTTP routes. The Socket.IO relay shares the same HTTP server (see relay/relay.ts). */
export function createApp(database: Database, lifetimes: Lifetimes, clientOrigin: string): Express {
  const app = express();
  app.disable("x-powered-by");

  // B31: the relay only answers JSON, so nothing may run, load or frame from its responses.
  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
    next();
  });

  // The web app lives on another address, so the browser needs permission to read /api answers.
  app.use("/api", (_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", clientOrigin);
    res.setHeader("Vary", "Origin");
    next();
  });

  // API spec section 2: the lifetimes the Home screen may offer.
  app.get("/api/config", (_req, res) => {
    res.json(lifetimes.toRelayConfig());
  });

  // API spec section 2: healthy only when the database answers too.
  app.get("/healthz", async (_req, res) => {
    const reachable = await database.isReachable();
    res.status(reachable ? 200 : 503).json(reachable ? HEALTHY : UNHEALTHY);
  });

  return app;
}
