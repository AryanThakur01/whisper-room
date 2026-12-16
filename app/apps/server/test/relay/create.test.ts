import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RelayHarness } from "../support/relay-harness";
import { Requests } from "../support/requests";

const HOUR = 60 * 60 * 1000;
let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start();
});
afterAll(() => relay.stop());

describe("create", () => {
  it("answers with a chat id and an expiry 24 hours ahead", async () => {
    const { client } = await relay.connect();
    const before = Date.now();
    const result = await client.emitWithAck("create", Requests.create());
    if (!result.ok) throw new Error(result.error.message);
    expect(result.chatId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(result.expiresAt - before).toBeGreaterThanOrEqual(24 * HOUR);
    expect(result.expiresAt - Date.now()).toBeLessThanOrEqual(24 * HOUR);
  });

  it("gives every chat its own id", async () => {
    const { client } = await relay.connect();
    const first = await client.emitWithAck("create", Requests.create());
    const second = await client.emitWithAck("create", Requests.create());
    expect(first.ok && second.ok && first.chatId !== second.chatId).toBe(true);
  });

  it("refuses a lifetime other than 24 hours", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", Requests.create({ lifetimeHours: 6 }));
    expect(result).toMatchObject({ ok: false, error: { code: "LIFETIME_NOT_ALLOWED" } });
  });
});

describe("create with a bad payload", () => {
  const valid = Requests.create();
  const badPayloads = {
    "an extra field": { ...valid, admin: true },
    "a missing token": { ...valid, token: undefined },
    "a short key": { ...valid, bundle: { ...valid.bundle, identityKey: "abc" } },
    "a fractional lifetime": { ...valid, lifetimeHours: 1.5 },
    "a string instead of an object": "create me a chat",
  };

  it.each(Object.entries(badPayloads))("answers BAD_REQUEST for %s", async (_, payload) => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", payload as never);
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
  });

  it("ignores a create sent without a callback", async () => {
    const { client } = await relay.connect();
    const untyped = client as unknown as { emit: (event: string, payload: unknown) => void };
    untyped.emit("create", Requests.create());
    const result = await client.emitWithAck("create", Requests.create());
    expect(result.ok).toBe(true);
  });
});
