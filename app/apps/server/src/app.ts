import express, { type Express } from "express";

/** HTTP routes. The WebSocket relay shares the same HTTP server (see relay.ts). */
export function createApp(): Express {
  const app = express();
  app.disable("x-powered-by");

  app.get("/healthz", (_req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}
