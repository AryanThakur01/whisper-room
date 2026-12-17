import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ChatStore } from "../chats/chat-store";
import { TokenHash } from "../chats/token-hash";
import { queuedMessages } from "../db/schema";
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
