import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Delivery } from "@whisper-room/protocol";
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

/** Alice creates a chat, then her connection drops; returns what her tab would have saved. */
async function aliceCreatesThenDrops() {
  const { client: alice } = await relay.connect();
  const request = Requests.create();
  const created = await alice.emitWithAck("create", request);
  if (!created.ok) throw new Error(created.error.message);
  alice.disconnect();
  return { chatId: created.chatId, expiresAt: created.expiresAt, token: request.token };
}

describe("resume", () => {
  it("gives the host back her seat on a new connection", async () => {
    const { chatId, expiresAt, token } = await aliceCreatesThenDrops();
    const { client: alice } = await relay.connect();
    const result = await alice.emitWithAck("resume", { chatId, token });
    expect(result).toEqual({
      ok: true,
      role: "host",
      expiresAt,
      peerJoined: false,
      peerOnline: false,
    });
    expect(await relay.roomMembers(chatId)).toEqual([alice.id]);
  });

  it("delivers what arrived while she was away, after answering", async () => {
    const { chatId, token } = await aliceCreatesThenDrops();
    const { client: bob } = await relay.connect();
    const envelope = Requests.firstEnvelope();
    await bob.emitWithAck("join", { chatId, token: Requests.token(), envelope });

    const { client: alice } = await relay.connect();
    const delivered = new Promise<Delivery>((resolve) => alice.once("deliver", resolve));
    const result = await alice.emitWithAck("resume", { chatId, token });
    expect(result).toMatchObject({ ok: true, peerJoined: true, peerOnline: true });
    expect(await delivered).toMatchObject({ chatId, envelope });
  });

  it("lets the resumed connection send again", async () => {
    const { chatId, token } = await aliceCreatesThenDrops();
    const { client: bob } = await relay.connect();
    await bob.emitWithAck("join", {
      chatId,
      token: Requests.token(),
      envelope: Requests.firstEnvelope(),
    });
    const { client: alice } = await relay.connect();
    alice.on("deliver", (_delivery, confirm) => confirm());
    await alice.emitWithAck("resume", { chatId, token });
    const sent = await alice.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(sent.ok).toBe(true);
  });

  it("answers UNAUTHORIZED to someone with the chat id but not the token", async () => {
    const { chatId } = await aliceCreatesThenDrops();
    const { client: stranger } = await relay.connect();
    const result = await stranger.emitWithAck("resume", { chatId, token: Requests.token() });
    expect(result).toMatchObject({ ok: false, error: { code: "UNAUTHORIZED" } });
    expect(await relay.roomMembers(chatId)).toEqual([]);
  });

  it("answers CHAT_NOT_FOUND for a chat that has ended", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("resume", {
      chatId: UNKNOWN_CHAT,
      token: Requests.token(),
    });
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_NOT_FOUND" } });
  });

  it("answers BAD_REQUEST for a malformed token", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("resume", { chatId: UNKNOWN_CHAT, token: "abc" });
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
  });

  it("keeps a resumed message queued until it is confirmed", async () => {
    const { chatId, token } = await aliceCreatesThenDrops();
    const { client: bob } = await relay.connect();
    await bob.emitWithAck("join", {
      chatId,
      token: Requests.token(),
      envelope: Requests.firstEnvelope(),
    });
    const { client: alice } = await relay.connect();
    alice.once("deliver", (_delivery, confirm) => confirm());
    await alice.emitWithAck("resume", { chatId, token });
    await vi.waitFor(async () => expect(await relay.queuedCount(chatId)).toBe(0));
  });
});
