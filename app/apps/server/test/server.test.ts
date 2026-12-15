import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { io } from "socket.io-client";
import { createRelayServer } from "../src/server";

const { server, relay } = createRelayServer();
let host = "";

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  host = `localhost:${(server.address() as AddressInfo).port}`;
});

// Closing the relay also closes the HTTP server.
afterAll(() => relay.close());

describe("relay server", () => {
  it("answers the health check", async () => {
    const res = await fetch(`http://${host}/healthz`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("sends hello when a Socket.IO client connects", async () => {
    const options = { transports: ["websocket"], forceNew: true };
    const socket = io(`http://${host}`, options);
    const hello = await new Promise((resolve) => socket.once("hello", resolve));
    socket.disconnect();
    expect(hello).toMatchObject({ protocolVersion: 1 });
  });
});
