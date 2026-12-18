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
    const delivery = await queue.add(chatId, "guest", envelope);
    expect(delivery).toEqual({ chatId, msgId: expect.any(Number), envelope });
    expect(delivery!.msgId).toBeGreaterThan(rows[2]!.id);
    expect(await queue.forRecipient(chatId, "guest")).toHaveLength(2);
  });

  it("refuses an unknown chat", async () => {
    expect(await queue.add("k7Qz2mPaV0bM2rT8wYc1eH", "guest", Requests.firstEnvelope())).toBeNull();
  });

  it("refuses an expired chat", async () => {
    const createdAt = new Date(Date.now() - 2 * HOUR);
    const expiresAt = new Date(Date.now() - HOUR);
    const row = { hostBundle: {} as never, lifetimeHours: 1, createdAt, expiresAt };
    const [chat] = await database.db.insert(chatsTable).values(row).returning();
    expect(await queue.add(chat!.id, "guest", Requests.firstEnvelope())).toBeNull();
  });
});
