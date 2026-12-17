import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { BundleJson } from "@whisper-room/protocol";
import { ChatStore } from "../../src/chats/chat-store";
import { TokenHash } from "../../src/chats/token-hash";
import { chats, participants } from "../../src/db/schema";
import { Requests } from "../support/requests";
import { TestDatabase } from "../support/test-database";

const HOUR = 60 * 60 * 1000;
const database = TestDatabase.open();
const store = new ChatStore(database.db);

function newChat(lifetimeHours = 6) {
  const { bundle, token } = Requests.create();
  return { bundle, lifetimeHours, tokenHash: TokenHash.of(token) };
}

beforeEach(() => TestDatabase.reset(database));
afterAll(() => database.close());

describe("ChatStore.create", () => {
  it("saves the chat with its bundle and returns its id", async () => {
    const chat = newChat();
    const { chatId } = await store.create(chat);
    const [row] = await database.db.select().from(chats);
    expect(row).toMatchObject({ id: chatId, hostBundle: chat.bundle, lifetimeHours: 6 });
  });

  it("sets the expiry exactly `lifetime` hours after creation", async () => {
    const { expiresAt } = await store.create(newChat(6));
    const [row] = await database.db.select().from(chats);
    expect(row?.expiresAt).toEqual(expiresAt);
    expect(expiresAt.getTime() - row!.createdAt.getTime()).toBe(6 * HOUR);
  });

  it("seats the host with the token's hash only", async () => {
    const chat = newChat();
    const { chatId } = await store.create(chat);
    const seats = await database.db.select().from(participants);
    expect(seats).toHaveLength(1);
    expect(seats[0]).toMatchObject({ chatId, role: "host", tokenHash: chat.tokenHash });
  });

  it("saves nothing when the host seat can't be saved", async () => {
    const broken = { ...newChat(), tokenHash: Buffer.alloc(31) };
    await expect(store.create(broken)).rejects.toThrow();
    expect(await database.db.select().from(chats)).toHaveLength(0);
  });
});

describe("ChatStore.findBundle", () => {
  async function addGuest(chatId: string) {
    const guestSeat = { chatId, role: "guest" as const, tokenHash: Buffer.alloc(32, 2) };
    await database.db.insert(participants).values(guestSeat);
  }

  async function insertExpiredChat() {
    const createdAt = new Date(Date.now() - 2 * HOUR);
    const expiresAt = new Date(Date.now() - HOUR);
    const row = { hostBundle: {} as BundleJson, lifetimeHours: 1, createdAt, expiresAt };
    const [chat] = await database.db.insert(chats).values(row).returning();
    return chat!.id;
  }

  it("finds a live chat's bundle and expiry, with no guest yet", async () => {
    const chat = newChat();
    const { chatId, expiresAt } = await store.create(chat);
    expect(await store.findBundle(chatId)).toEqual({
      bundle: chat.bundle,
      expiresAt,
      hasGuest: false,
    });
  });

  it("says when a guest already holds the seat", async () => {
    const { chatId } = await store.create(newChat());
    await addGuest(chatId);
    expect(await store.findBundle(chatId)).toMatchObject({ hasGuest: true });
  });

  it("finds nothing for an unknown chat", async () => {
    expect(await store.findBundle("k7Qz2mPaV0bM2rT8wYc1eH")).toBeNull();
  });

  it("finds nothing once the chat has expired", async () => {
    expect(await store.findBundle(await insertExpiredChat())).toBeNull();
  });
});
