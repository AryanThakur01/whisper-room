import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { PeerLeft, Presence } from "@whisper-room/protocol";
import { chats } from "../../db/schema";
import { RelayHarness, type TestClient } from "../../../testing/relay-harness";
import { Requests } from "../../../testing/requests";
import { TestDatabase } from "../../../testing/test-database";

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

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const chatRow = (chatId: string) => database.db.select().from(chats).where(eq(chats.id, chatId));

/** Every `peer_left` and `presence` push a client receives. */
function pushesTo(client: TestClient) {
  const left: PeerLeft[] = [];
  const presence: Presence[] = [];
  client.on("peer_left", (event) => left.push(event));
  client.on("presence", (event) => presence.push(event));
  return { left, presence };
}

/** Alice hosts, Bob joins; Bob's first message stays queued for Alice (she never confirms). */
async function chatWithBoth() {
  const { client: alice } = await relay.connect();
  const create = Requests.create();
  const created = await alice.emitWithAck("create", create);
  if (!created.ok) throw new Error(created.error.message);
  const { client: bob } = await relay.connect();
  const bobToken = Requests.token();
  const join = { chatId: created.chatId, token: bobToken, envelope: Requests.firstEnvelope() };
  await bob.emitWithAck("join", join);
  await settle();
  return { alice, bob, chatId: created.chatId, aliceToken: create.token, bobToken };
}

describe("leave", () => {
  it("deletes the chat, with its queued messages, and tells only the other person", async () => {
    const { alice, bob, chatId, aliceToken } = await chatWithBoth();
    const heardByAlice = pushesTo(alice);
    const heardByBob = pushesTo(bob);
    expect(await relay.queuedCount(chatId)).toBe(1);

    expect(await alice.emitWithAck("leave", { chatId, token: aliceToken })).toEqual({ ok: true });
    await settle();
    expect(await chatRow(chatId)).toEqual([]);
    expect(await relay.queuedCount(chatId)).toBe(0);
    expect(heardByBob.left).toEqual([{ chatId }]);
    expect(heardByAlice.left).toEqual([]);
  });

  it("lets the guest end the chat too", async () => {
    const { alice, bob, chatId, bobToken } = await chatWithBoth();
    const heardByAlice = pushesTo(alice);
    expect(await bob.emitWithAck("leave", { chatId, token: bobToken })).toEqual({ ok: true });
    await settle();
    expect(heardByAlice.left).toEqual([{ chatId }]);
  });

  it("works from a new connection that hasn't resumed yet, like right after a refresh", async () => {
    const { alice, bob, chatId, aliceToken } = await chatWithBoth();
    const heardByOldAlice = pushesTo(alice);
    const heardByBob = pushesTo(bob);
    const { client: aliceAgain } = await relay.connect();
    expect(await aliceAgain.emitWithAck("leave", { chatId, token: aliceToken })).toEqual({
      ok: true,
    });
    await settle();
    expect(heardByBob.left).toEqual([{ chatId }]);
    // Alice's old connection is still in the room, but she ended the chat herself.
    expect(heardByOldAlice.left).toEqual([]);
  });

  it("answers UNAUTHORIZED to a token that holds no seat, and keeps the chat", async () => {
    const { chatId } = await chatWithBoth();
    const { client: stranger } = await relay.connect();
    const result = await stranger.emitWithAck("leave", { chatId, token: Requests.token() });
    expect(result).toMatchObject({ ok: false, error: { code: "UNAUTHORIZED" } });
    expect(await chatRow(chatId)).toHaveLength(1);
  });

  it("succeeds when the chat is already gone, so both can end it at once", async () => {
    const { alice, bob, chatId, aliceToken, bobToken } = await chatWithBoth();
    const results = await Promise.all([
      alice.emitWithAck("leave", { chatId, token: aliceToken }),
      bob.emitWithAck("leave", { chatId, token: bobToken }),
    ]);
    expect(results).toEqual([{ ok: true }, { ok: true }]);
  });

  it("refuses the other person's next message with CHAT_NOT_FOUND", async () => {
    const { alice, bob, chatId, aliceToken } = await chatWithBoth();
    await alice.emitWithAck("leave", { chatId, token: aliceToken });
    const result = await bob.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_NOT_FOUND" } });
  });

  it("sends no offline notice when the leaver's connection closes afterwards", async () => {
    const { alice, bob, chatId, aliceToken } = await chatWithBoth();
    const heardByBob = pushesTo(bob);
    await alice.emitWithAck("leave", { chatId, token: aliceToken });
    alice.disconnect();
    await settle();
    expect(heardByBob.presence).toEqual([]);
  });

  it("answers BAD_REQUEST without a token", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("leave", { chatId: "k7Qz2mPaV0bM2rT8wYc1eH" } as never);
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
    await vi.waitFor(() => expect(client.connected).toBe(true));
  });
});
