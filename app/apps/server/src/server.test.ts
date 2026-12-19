import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chats } from "./db/schema";
import { Requests } from "../testing/requests";
import { PROTOCOL_VERSION } from "@whisper-room/protocol";
import { RelayHarness } from "../testing/relay-harness";
import { TestDatabase } from "../testing/test-database";

const database = TestDatabase.open();
let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start(database);
});
afterAll(async () => {
  await relay.stop();
  await database.close();
});

async function health(url: string) {
  const response = await fetch(`${url}/healthz`);
  return { status: response.status, body: await response.json() };
}

describe("relay server", () => {
  it("is healthy when the database answers", async () => {
    expect(await health(relay.url)).toEqual({ status: 200, body: { status: "ok" } });
  });

  it("is unavailable when the database doesn't", async () => {
    const closed = TestDatabase.open();
    await closed.close();
    const broken = await RelayHarness.start(closed);
    expect(await health(broken.url)).toEqual({ status: 503, body: { status: "unavailable" } });
    await broken.stop();
  });

  it("greets every connection with the protocol version and server time", async () => {
    const before = Date.now();
    const { hello } = await relay.connect();
    expect(hello.protocolVersion).toBe(PROTOCOL_VERSION);
    expect(hello.serverTime).toBeGreaterThanOrEqual(before);
  });

  it.each(["/healthz", "/api/config"])("sends protective headers with %s", async (path) => {
    const { headers } = await fetch(`${relay.url}${path}`);
    expect(headers.get("content-security-policy")).toBe(
      "default-src 'none'; frame-ancestors 'none'",
    );
    expect(headers.get("x-content-type-options")).toBe("nosniff");
    expect(headers.get("referrer-policy")).toBe("no-referrer");
    expect(headers.get("strict-transport-security")).toMatch(/^max-age=\d+; includeSubDomains$/);
  });

  it("serves the lifetime options to the web app's origin only", async () => {
    const response = await fetch(`${relay.url}/api/config`);
    expect(response.status).toBe(200);
    expect(response.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect(await response.json()).toEqual({
      lifetimeOptionsHours: [1, 6, 12, 24],
      defaultLifetimeHours: 24,
      maxLifetimeHours: 24,
    });
  });

  it("tells both people when their chat expires, and deletes it", async () => {
    const { client: alice } = await relay.connect();
    const created = await alice.emitWithAck("create", Requests.create());
    if (!created.ok) throw new Error(created.error.message);
    const { chatId } = created;
    const { client: bob } = await relay.connect();
    const envelope = Requests.firstEnvelope();
    await bob.emitWithAck("join", { chatId, token: Requests.token(), envelope });

    const aliceTold = new Promise((resolve) => alice.once("expired", resolve));
    const bobTold = new Promise((resolve) => bob.once("expired", resolve));
    await TestDatabase.backdate(database, chatId);
    await relay.expireNow();
    expect(await aliceTold).toEqual({ chatId });
    expect(await bobTold).toEqual({ chatId });
    expect(await relay.roomMembers(chatId)).toEqual([]);
    const stillThere = await database.db.select().from(chats).where(eq(chats.id, chatId));
    expect(stillThere).toHaveLength(0);
  });
});
