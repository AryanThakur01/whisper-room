import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ChatStore } from "../chats/chat-store";
import { TokenHash } from "../chats/token-hash";
import { chats as chatsTable, queuedMessages } from "../db/schema";
import { QueueStore } from "./queue-store";
import { Requests } from "../../testing/requests";
import { TestDatabase } from "../../testing/test-database";

const database = TestDatabase.open();
const queue = new QueueStore(database.db);
const chats = new ChatStore(database.db);

beforeEach(() => TestDatabase.reset(database));
afterAll(() => database.close());

async function chatWithMessages() {
  const { bundle, token } = Requests.create();
  const { chatId } = await chats.create({
    bundle,
    lifetimeHours: 24,
    tokenHash: TokenHash.of(token),
  });
  const message = (recipientRole: "host" | "guest") => ({
    chatId,
    recipientRole,
    envelope: Requests.firstEnvelope(),
  });
  const rows = await database.db
    .insert(queuedMessages)
    .values([message("host"), message("guest"), message("host")])
    .returning();
  return { chatId, rows };
}

describe("QueueStore.forRecipient", () => {
  it("lists only that person's messages, oldest first", async () => {
    const { chatId, rows } = await chatWithMessages();
    const forHost = await queue.forRecipient(chatId, "host");
    expect(forHost.map((message) => message.msgId)).toEqual([rows[0]!.id, rows[2]!.id]);
    expect(forHost[0]).toEqual({ chatId, msgId: rows[0]!.id, envelope: rows[0]!.envelope });
  });
});

describe("QueueStore.remove", () => {
  it("deletes a delivered message", async () => {
    const { chatId, rows } = await chatWithMessages();
    await queue.remove(rows[0]!.id, chatId, "host");
    expect(await queue.forRecipient(chatId, "host")).toHaveLength(1);
  });

  it("never deletes someone else's message", async () => {
    const { chatId, rows } = await chatWithMessages();
    await queue.remove(rows[0]!.id, chatId, "guest");
    expect(await queue.forRecipient(chatId, "host")).toHaveLength(2);
  });
});

describe("QueueStore.add", () => {
  const HOUR = 60 * 60 * 1000;

  it("queues a message for the recipient and returns it with a new id", async () => {
    const { chatId, rows } = await chatWithMessages();
    const envelope = Requests.firstEnvelope();
    const outcome = await queue.add(chatId, "guest", envelope);
    expect(outcome).toEqual({
      status: "queued",
      delivery: { chatId, msgId: expect.any(Number), envelope },
    });
    if (outcome.status !== "queued") throw new Error("not queued");
    expect(outcome.delivery.msgId).toBeGreaterThan(rows[2]!.id);
    expect(await queue.forRecipient(chatId, "guest")).toHaveLength(2);
  });

  it("refuses an unknown chat", async () => {
    const outcome = await queue.add("k7Qz2mPaV0bM2rT8wYc1eH", "guest", Requests.firstEnvelope());
    expect(outcome).toEqual({ status: "not-found" });
  });

  it("refuses an expired chat", async () => {
    const createdAt = new Date(Date.now() - 2 * HOUR);
    const expiresAt = new Date(Date.now() - HOUR);
    const row = { hostBundle: {} as never, lifetimeHours: 1, createdAt, expiresAt };
    const [chat] = await database.db.insert(chatsTable).values(row).returning();
    expect(await queue.add(chat!.id, "guest", Requests.firstEnvelope())).toEqual({
      status: "not-found",
    });
  });

  it("holds at most 500 messages per person", () => {
    expect(QueueStore.MAX_PER_RECIPIENT).toBe(500);
  });

  it("refuses a message once its recipient's queue is full; the other person's is separate", async () => {
    const small = new QueueStore(database.db, 3);
    const { chatId } = await chatWithMessages(); // 2 for the host, 1 for the guest
    expect(await small.add(chatId, "host", Requests.envelope())).toMatchObject({
      status: "queued",
    });
    expect(await small.add(chatId, "host", Requests.envelope())).toEqual({ status: "full" });
    expect(await small.add(chatId, "guest", Requests.envelope())).toMatchObject({
      status: "queued",
    });
  });

  it("frees room once a message is delivered", async () => {
    const small = new QueueStore(database.db, 2);
    const { chatId, rows } = await chatWithMessages();
    expect(await small.add(chatId, "host", Requests.envelope())).toEqual({ status: "full" });
    await small.remove(rows[0]!.id, chatId, "host");
    expect(await small.add(chatId, "host", Requests.envelope())).toMatchObject({
      status: "queued",
    });
  });

  it("never goes over the limit when many messages arrive at once", async () => {
    const small = new QueueStore(database.db, 3);
    // A race shows up only sometimes, so give it many rounds to show up in.
    for (let round = 0; round < 10; round++) {
      const { chatId } = await chatWithMessages(); // 2 already wait for the host
      const adds = Array.from({ length: 20 }, () => small.add(chatId, "host", Requests.envelope()));
      const outcomes = await Promise.all(adds);
      expect(outcomes.filter((outcome) => outcome.status === "queued")).toHaveLength(1);
      expect(await small.forRecipient(chatId, "host")).toHaveLength(3);
    }
  });
});
