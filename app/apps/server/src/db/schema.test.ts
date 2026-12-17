import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { EnvelopeJson } from "@whisper-room/protocol";
import { chats, participants, queuedMessages } from "./schema";
import { TestDatabase } from "../../testing/test-database";

const HOUR = 60 * 60 * 1000;
const database = TestDatabase.open();
const tokenHash = Buffer.alloc(32, 1);

beforeEach(() => TestDatabase.reset(database));
afterAll(() => database.close());

function insertChat(overrides: Partial<typeof chats.$inferInsert> = {}) {
  const expiresAt = new Date(Date.now() + 24 * HOUR);
  const chat = { hostBundle: {} as never, lifetimeHours: 24, expiresAt, ...overrides };
  return database.db.insert(chats).values(chat).returning();
}

describe("chats", () => {
  it("makes a 22 character id on insert", async () => {
    const [chat] = await insertChat();
    expect(chat?.id).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it("refuses a lifetime that isn't positive", async () => {
    await expect(insertChat({ lifetimeHours: 0 })).rejects.toThrow();
  });

  it("refuses an expiry before creation", async () => {
    await expect(insertChat({ expiresAt: new Date(Date.now() - HOUR) })).rejects.toThrow();
  });
});

describe("participants", () => {
  it("allows one host and one guest, never a second of either", async () => {
    const [chat] = await insertChat();
    const seat = (role: "host" | "guest") => ({ chatId: chat!.id, role, tokenHash });
    await database.db.insert(participants).values([seat("host"), seat("guest")]);
    await expect(database.db.insert(participants).values(seat("guest"))).rejects.toThrow();
  });

  it("refuses a seat in a chat that doesn't exist", async () => {
    const seat = { chatId: "no-such-chat", role: "host" as const, tokenHash };
    await expect(database.db.insert(participants).values(seat)).rejects.toThrow();
  });

  it("disappears with its chat", async () => {
    const [chat] = await insertChat();
    await database.db.insert(participants).values({ chatId: chat!.id, role: "host", tokenHash });
    await database.db.delete(chats).where(eq(chats.id, chat!.id));
    expect(await database.db.select().from(participants)).toHaveLength(0);
  });
});

describe("queued_messages", () => {
  const envelope = { header: { dh: "d", pn: 0, n: 0 }, ciphertext: "c" } as EnvelopeJson;

  it("numbers messages in the order they're queued", async () => {
    const [chat] = await insertChat();
    const message = { chatId: chat!.id, recipientRole: "host" as const, envelope };
    const rows = await database.db.insert(queuedMessages).values([message, message]).returning();
    expect(rows[1]!.id).toBeGreaterThan(rows[0]!.id);
  });

  it("only holds messages for a host or a guest", async () => {
    const [chat] = await insertChat();
    const message = { chatId: chat!.id, recipientRole: "admin" as never, envelope };
    await expect(database.db.insert(queuedMessages).values(message)).rejects.toThrow();
  });

  it("disappears with its chat", async () => {
    const [chat] = await insertChat();
    await database.db
      .insert(queuedMessages)
      .values({ chatId: chat!.id, recipientRole: "host", envelope });
    await database.db.delete(chats).where(eq(chats.id, chat!.id));
    expect(await database.db.select().from(queuedMessages)).toHaveLength(0);
  });
});
