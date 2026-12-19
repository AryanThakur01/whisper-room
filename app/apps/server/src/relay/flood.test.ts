import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RelayHarness } from "../../testing/relay-harness";
import { Requests } from "../../testing/requests";
import { TestDatabase } from "../../testing/test-database";

const database = TestDatabase.open();
let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start(database);
});
beforeEach(() => TestDatabase.reset(database));
afterAll(async () => {
  await relay.stop();
  await database.close();
});

describe("rate limits over a real connection", () => {
  it("answers RATE_LIMITED to the 6th create in a minute", async () => {
    const { client } = await relay.connect();
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await client.emitWithAck("create", Requests.create()));
    expect(results.slice(0, 5).every((result) => result.ok)).toBe(true);
    expect(results[5]).toMatchObject({ ok: false, error: { code: "RATE_LIMITED" } });
  });

  it("gives each connection its own allowance", async () => {
    const { client: first } = await relay.connect();
    for (let i = 0; i < 5; i++) await first.emitWithAck("create", Requests.create());
    const { client: second } = await relay.connect();
    expect(await second.emitWithAck("create", Requests.create())).toMatchObject({ ok: true });
  });

  it("disconnects a client that floods events, known or not", async () => {
    const { client } = await relay.connect();
    const closed = new Promise<string>((resolve) => client.once("disconnect", resolve));
    for (let i = 0; i < 200; i++) (client as unknown as { emit(e: string): void }).emit("nonsense");
    expect(await closed).toBe("io server disconnect");
  });

  it("disconnects a client that sends a payload over 32 KB", async () => {
    const { client } = await relay.connect();
    const closed = new Promise<string>((resolve) => client.once("disconnect", resolve));
    const huge = { ...Requests.create(), padding: "x".repeat(33 * 1024) };
    client.emit("create", huge as never, () => {});
    expect(await closed).toBe("transport close");
  });
});
