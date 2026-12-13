import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { createRelayServer } from "../src/server";

const { server, wss } = createRelayServer();
let host = "";

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  host = `localhost:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  wss.close();
  await new Promise((resolve) => server.close(resolve));
});

describe("relay server", () => {
  it("answers the health check", async () => {
    const res = await fetch(`http://${host}/healthz`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("sends hello when a WebSocket connects", async () => {
    const socket = new WebSocket(`ws://${host}/ws`);
    const frame = await new Promise<string>((resolve) =>
      socket.once("message", (data) => resolve(String(data))),
    );
    socket.close();
    expect(JSON.parse(frame)).toMatchObject({ type: "hello", protocolVersion: 1 });
  });
});
