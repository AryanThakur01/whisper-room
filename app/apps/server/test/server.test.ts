import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";
import { RelayHarness } from "./support/relay-harness";

let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start();
});
afterAll(() => relay.stop());

describe("relay server", () => {
  it("answers the health check", async () => {
    const response = await fetch(`${relay.url}/healthz`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("greets every connection with the protocol version and server time", async () => {
    const before = Date.now();
    const { hello } = await relay.connect();
    expect(hello.protocolVersion).toBe(PROTOCOL_VERSION);
    expect(hello.serverTime).toBeGreaterThanOrEqual(before);
  });
});
