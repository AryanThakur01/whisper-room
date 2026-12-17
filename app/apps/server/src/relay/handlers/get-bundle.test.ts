import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { participants } from "../../db/schema";
import { RelayHarness } from "../../../testing/relay-harness";
import { Requests } from "../../../testing/requests";
import { TestDatabase } from "../../../testing/test-database";

const UNKNOWN_CHAT = "k7Qz2mPaV0bM2rT8wYc1eH";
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

/** Alice creates a chat on her own connection; returns what she sent and got back. */
async function aliceCreatesChat() {
  const { client: alice } = await relay.connect();
  const request = Requests.create();
  const result = await alice.emitWithAck("create", request);
  if (!result.ok) throw new Error(result.error.message);
  return { request, chatId: result.chatId, expiresAt: result.expiresAt };
}

describe("get_bundle", () => {
  it("gives the guest the host's public bundle and the expiry", async () => {
    const chat = await aliceCreatesChat();
    const { client: bob } = await relay.connect();
    const result = await bob.emitWithAck("get_bundle", { chatId: chat.chatId });
    expect(result).toEqual({ ok: true, bundle: chat.request.bundle, expiresAt: chat.expiresAt });
  });

  it("answers CHAT_NOT_FOUND for a chat that doesn't exist", async () => {
    const { client: bob } = await relay.connect();
    const result = await bob.emitWithAck("get_bundle", { chatId: UNKNOWN_CHAT });
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_NOT_FOUND" } });
  });

  it("answers CHAT_FULL once a guest holds the seat", async () => {
    const { chatId } = await aliceCreatesChat();
    const guestSeat = { chatId, role: "guest" as const, tokenHash: Buffer.alloc(32, 2) };
    await database.db.insert(participants).values(guestSeat);
    const { client: bob } = await relay.connect();
    const result = await bob.emitWithAck("get_bundle", { chatId });
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_FULL" } });
  });

  it.each([
    ["a short chat id", { chatId: "abc" }],
    ["an extra field", { chatId: UNKNOWN_CHAT, admin: true }],
    ["no chat id", {}],
  ])("answers BAD_REQUEST for %s", async (_, payload) => {
    const { client: bob } = await relay.connect();
    const result = await bob.emitWithAck("get_bundle", payload as never);
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
  });
});
