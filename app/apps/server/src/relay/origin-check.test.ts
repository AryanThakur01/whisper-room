import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { io } from "socket.io-client";
import { config } from "../config";
import { RelayHarness } from "../../testing/relay-harness";
import { TestDatabase } from "../../testing/test-database";

const database = TestDatabase.open();
let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start(database);
});
afterAll(async () => {
  await relay.stop();
  await database.close();
});

/** Tries to connect with the given Origin header; resolves true when the relay accepts. */
function connectsFrom(origin: string | undefined): Promise<boolean> {
  const extraHeaders: Record<string, string> = origin ? { origin } : {};
  const options = { transports: ["websocket"], reconnection: false, forceNew: true, extraHeaders };
  const client = io(relay.url, options);
  return new Promise((resolve) => {
    client.once("connect", () => (client.disconnect(), resolve(true)));
    client.once("connect_error", () => (client.disconnect(), resolve(false)));
  });
}

describe("origin check", () => {
  it("accepts connections from the app's own origin", async () => {
    expect(await connectsFrom(config.clientOrigin)).toBe(true);
  });

  it("refuses connections from another site", async () => {
    expect(await connectsFrom("https://evil.example")).toBe(false);
  });

  it("refuses a look-alike origin", async () => {
    expect(await connectsFrom(`${config.clientOrigin}.evil.example`)).toBe(false);
  });

  it("refuses connections that send no origin", async () => {
    expect(await connectsFrom(undefined)).toBe(false);
  });
});
