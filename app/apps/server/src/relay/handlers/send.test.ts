import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Delivery } from "@whisper-room/protocol";
import { chats, queuedMessages } from "../../db/schema";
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

const queued = () => database.db.select().from(queuedMessages);

/** Alice creates a chat and Bob joins it; Alice confirms Bob's first message so the queue starts empty. */
async function aliceAndBob() {
  const { client: alice } = await relay.connect();
  const created = await alice.emitWithAck("create", Requests.create());
  if (!created.ok) throw new Error(created.error.message);
  const { chatId } = created;
  alice.once("deliver", (_delivery, confirm) => confirm());
  const { client: bob } = await relay.connect();
  const firstEnvelope = Requests.firstEnvelope();
  await bob.emitWithAck("join", { chatId, token: Requests.token(), envelope: firstEnvelope });
  await vi.waitFor(async () => expect(await queued()).toHaveLength(0));
  return { alice, bob, chatId };
}

function nextDelivery(client: TestClient, confirm = true) {
  return new Promise<Delivery>((resolve) =>
    client.once("deliver", (delivery, done) => {
      resolve(delivery);
      if (confirm) done();
    }),
  );
}

describe("send", () => {
  it("queues Alice's message for Bob, answers with its id and delivers it", async () => {
    const { alice, bob, chatId } = await aliceAndBob();
    const delivered = nextDelivery(bob, false);
    const envelope = Requests.envelope();
    const result = await alice.emitWithAck("send", { chatId, envelope });
    if (!result.ok) throw new Error(result.error.message);
    expect(await delivered).toEqual({ chatId, msgId: result.msgId, envelope });
    expect(await queued()).toMatchObject([{ id: result.msgId, recipientRole: "guest" }]);
  });

  it("queues Bob's message for Alice", async () => {
    const { alice, bob, chatId } = await aliceAndBob();
    const delivered = nextDelivery(alice, false);
    await bob.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    await delivered;
    expect(await queued()).toMatchObject([{ recipientRole: "host" }]);
  });

  it("deletes the message once the recipient confirms it", async () => {
    const { alice, bob, chatId } = await aliceAndBob();
    const delivered = nextDelivery(bob);
    await alice.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    await delivered;
    await vi.waitFor(async () => expect(await queued()).toHaveLength(0));
  });

  it("keeps the message queued while the recipient is offline", async () => {
    const { alice, bob, chatId } = await aliceAndBob();
    bob.disconnect();
    const result = await alice.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(result.ok).toBe(true);
    expect(await queued()).toHaveLength(1);
  });

  it("answers UNAUTHORIZED to a connection without a seat in the chat", async () => {
    const { chatId } = await aliceAndBob();
    const { client: stranger } = await relay.connect();
    const result = await stranger.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(result).toMatchObject({ ok: false, error: { code: "UNAUTHORIZED" } });
    expect(await queued()).toHaveLength(0);
  });

  it("answers CHAT_NOT_FOUND once the chat has ended", async () => {
    const { alice, chatId } = await aliceAndBob();
    await database.db.delete(chats);
    const result = await alice.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(result).toMatchObject({ ok: false, error: { code: "CHAT_NOT_FOUND" } });
  });

  it.each([
    ["an envelope carrying a handshake header", { envelope: Requests.firstEnvelope() }],
    ["no envelope", { envelope: undefined }],
    ["an extra field", { envelope: Requests.envelope(), urgent: true }],
  ])("answers BAD_REQUEST for %s", async (_, fields) => {
    const { alice, chatId } = await aliceAndBob();
    const result = await alice.emitWithAck("send", { chatId, ...fields } as never);
    expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
  });

  it("answers QUEUE_FULL once 500 messages already wait for the other person", async () => {
    const { alice, bob, chatId } = await aliceAndBob();
    bob.disconnect();
    const waiting = { chatId, recipientRole: "guest" as const, envelope: Requests.envelope() };
    await database.db.insert(queuedMessages).values(Array.from({ length: 500 }, () => waiting));
    const result = await alice.emitWithAck("send", { chatId, envelope: Requests.envelope() });
    expect(result).toMatchObject({ ok: false, error: { code: "QUEUE_FULL" } });
  });
});
