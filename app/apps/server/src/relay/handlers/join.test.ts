import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Delivery } from "@whisper-room/protocol";
import { TokenHash } from "../../chats/token-hash";
import { participants, queuedMessages } from "../../db/schema";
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

/** Alice creates a chat and stays connected unless told otherwise. */
async function aliceCreatesChat() {
  const { client: alice } = await relay.connect();
  const result = await alice.emitWithAck("create", Requests.create());
  if (!result.ok) throw new Error(result.error.message);
  return { alice, chatId: result.chatId, expiresAt: result.expiresAt };
}

async function bobJoins(chatId: string, token = Requests.token()) {
  const { client: bob } = await relay.connect();
  const envelope = Requests.firstEnvelope();
  const result = await bob.emitWithAck("join", { chatId, token, envelope });
  return { bob, token, envelope, result };
}

describe("join", () => {
  it("seats Bob, queues his first envelope for Alice and says she is online", async () => {
    const { chatId, expiresAt } = await aliceCreatesChat();
    const { token, envelope, result } = await bobJoins(chatId);
    expect(result).toEqual({ ok: true, expiresAt, peerOnline: true });
    const seats = await database.db.select().from(participants);
    expect(seats.find((seat) => seat.role === "guest")?.tokenHash).toEqual(TokenHash.of(token));
    const queued = await database.db.select().from(queuedMessages);
    expect(queued).toMatchObject([{ chatId, recipientRole: "host", envelope }]);
  });

  it("says when Alice is offline", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    alice.disconnect();
    const { result } = await bobJoins(chatId);
    expect(result).toMatchObject({ ok: true, peerOnline: false });
  });

  it("puts Bob's connection in the chat's room", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    const { bob } = await bobJoins(chatId);
    expect((await relay.roomMembers(chatId)).sort()).toEqual([alice.id, bob.id].sort());
  });

  it("answers CHAT_NOT_FOUND for a chat that doesn't exist", async () => {
    const { result } = await bobJoins(UNKNOWN_CHAT);
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_NOT_FOUND" } });
  });

  it("answers CHAT_FULL for a second guest", async () => {
    const { chatId } = await aliceCreatesChat();
    await bobJoins(chatId);
    const { result } = await bobJoins(chatId);
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_FULL" } });
  });

  it("answers ok again when Bob retries with the same token", async () => {
    const { chatId } = await aliceCreatesChat();
    const { token } = await bobJoins(chatId);
    const { result } = await bobJoins(chatId, token);
    expect(result).toMatchObject({ ok: true });
    expect(await database.db.select().from(queuedMessages)).toHaveLength(1);
  });
});

describe("join pushes to Alice", () => {
  const queued = () => database.db.select().from(queuedMessages);

  it("tells Alice that Bob joined", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    const peerJoined = new Promise((resolve) => alice.once("peer_joined", resolve));
    await bobJoins(chatId);
    expect(await peerJoined).toEqual({ chatId });
  });

  it("delivers Bob's first envelope and deletes it once Alice confirms", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    const delivered = new Promise<Delivery>((resolve) =>
      alice.once("deliver", (delivery, confirm) => {
        resolve(delivery);
        confirm();
      }),
    );
    const { envelope } = await bobJoins(chatId);
    expect(await delivered).toMatchObject({ chatId, envelope });
    await vi.waitFor(async () => expect(await queued()).toHaveLength(0));
  });

  it("keeps the message queued while Alice hasn't confirmed", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    const delivered = new Promise((resolve) => alice.once("deliver", resolve));
    await bobJoins(chatId);
    await delivered;
    expect(await queued()).toHaveLength(1);
  });

  it("keeps the message queued while Alice is offline", async () => {
    const { alice, chatId } = await aliceCreatesChat();
    alice.disconnect();
    await bobJoins(chatId);
    expect(await queued()).toHaveLength(1);
  });
});

describe("join with a bad payload", () => {
  const valid = {
    chatId: UNKNOWN_CHAT,
    token: Requests.token(),
    envelope: Requests.firstEnvelope(),
  };
  const { x3dh: _handshake, ...withoutHandshake } = valid.envelope;
  const badPayloads = {
    "an envelope without the X3DH header": { ...valid, envelope: withoutHandshake },
    "a short token": { ...valid, token: "abc" },
    "a negative counter": {
      ...valid,
      envelope: { ...valid.envelope, header: { dh: "x", pn: -1, n: 0 } },
    },
    "an extra field": { ...valid, admin: true },
  };

  it.each(Object.entries(badPayloads))("answers BAD_REQUEST for %s", async (_, payload) => {
    const { client: bob } = await relay.connect();
    const result = await bob.emitWithAck("join", payload as never);
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
  });
});
