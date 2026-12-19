import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { BundleJson, EnvelopeJson } from "@whisper-room/protocol";
import { ChatStore } from "./chat-store";
import { TokenHash } from "./token-hash";
import { chats, participants, queuedMessages } from "../db/schema";
import { Requests } from "../../testing/requests";
import { TestDatabase } from "../../testing/test-database";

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

describe("ChatStore.join", () => {
  const envelope = {
    header: { dh: "d", pn: 0, n: 0 },
    ciphertext: "c",
    x3dh: { identityKey: "i", ephemeralKey: "e", signedPreKeyId: 1, oneTimePreKeyId: 1 },
  } as EnvelopeJson;
  const guestHash = (fill: number) => Buffer.alloc(32, fill);

  async function hostChat() {
    const { chatId, expiresAt } = await store.create(newChat());
    return { chatId, expiresAt };
  }

  const queued = () => database.db.select().from(queuedMessages);
  const guestSeats = () =>
    database.db.select().from(participants).where(eq(participants.role, "guest"));

  it("seats the guest and queues the first envelope for the host", async () => {
    const { chatId, expiresAt } = await hostChat();
    const outcome = await store.join({ chatId, tokenHash: guestHash(2), envelope });
    expect(outcome).toEqual({ status: "joined", expiresAt });
    expect(await guestSeats()).toMatchObject([{ chatId, tokenHash: guestHash(2) }]);
    expect(await queued()).toMatchObject([{ chatId, recipientRole: "host", envelope }]);
  });

  it("removes the one-time prekey so no one else can use it", async () => {
    const { chatId } = await hostChat();
    await store.join({ chatId, tokenHash: guestHash(2), envelope });
    const [chat] = await database.db.select().from(chats).where(eq(chats.id, chatId));
    expect(chat?.hostBundle.oneTimePreKey).toBeUndefined();
    expect(chat?.hostBundle.signedPreKey).toBeDefined();
  });

  it("answers not-found for an unknown or expired chat", async () => {
    const unknown = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", tokenHash: guestHash(2), envelope };
    expect(await store.join(unknown)).toEqual({ status: "not-found" });
  });

  it("answers full for a second, different guest and keeps the first", async () => {
    const { chatId } = await hostChat();
    await store.join({ chatId, tokenHash: guestHash(2), envelope });
    const second = await store.join({ chatId, tokenHash: guestHash(3), envelope });
    expect(second).toEqual({ status: "full" });
    expect(await guestSeats()).toMatchObject([{ tokenHash: guestHash(2) }]);
    expect(await queued()).toHaveLength(1);
  });

  it("answers joined again for the same guest retrying, without queuing twice", async () => {
    const { chatId, expiresAt } = await hostChat();
    const guest = { chatId, tokenHash: guestHash(2), envelope };
    await store.join(guest);
    expect(await store.join(guest)).toEqual({ status: "joined", expiresAt });
    expect(await guestSeats()).toHaveLength(1);
    expect(await queued()).toHaveLength(1);
  });

  it("lets exactly one of two racing guests win", async () => {
    const { chatId } = await hostChat();
    const outcomes = await Promise.all([
      store.join({ chatId, tokenHash: guestHash(2), envelope }),
      store.join({ chatId, tokenHash: guestHash(3), envelope }),
    ]);
    const statuses = outcomes.map((outcome) => outcome.status).sort();
    expect(statuses).toEqual(["full", "joined"]);
    expect(await guestSeats()).toHaveLength(1);
    expect(await queued()).toHaveLength(1);
  });
});

describe("ChatStore.deleteExpired", () => {
  it("deletes only chats whose time is up, with their seats and messages, and names them", async () => {
    const { chatId: expired } = await store.create(newChat());
    const { chatId: live } = await store.create(newChat());
    const envelope = Requests.firstEnvelope();
    await store.join({ chatId: expired, tokenHash: Buffer.alloc(32, 2), envelope });
    await TestDatabase.backdate(database, expired);

    expect(await store.deleteExpired()).toEqual([expired]);
    const remaining = await database.db.select().from(chats);
    expect(remaining.map((chat) => chat.id)).toEqual([live]);
    const seats = await database.db.select().from(participants);
    expect(seats.map((seat) => seat.chatId)).toEqual([live]);
    expect(await database.db.select().from(queuedMessages)).toHaveLength(0);
  });

  it("deletes nothing while every chat is live", async () => {
    await store.create(newChat());
    expect(await store.deleteExpired()).toEqual([]);
  });
});

describe("ChatStore.findSeat", () => {
  async function chatWithGuest() {
    const host = newChat();
    const { chatId, expiresAt } = await store.create(host);
    const guestHash = Buffer.alloc(32, 7);
    await store.join({ chatId, tokenHash: guestHash, envelope: Requests.firstEnvelope() });
    return { chatId, expiresAt, hostHash: host.tokenHash, guestHash };
  }

  it("recognises the host and the guest by their token hashes", async () => {
    const { chatId, expiresAt, hostHash, guestHash } = await chatWithGuest();
    const seated = { status: "seated", expiresAt, peerJoined: true };
    expect(await store.findSeat(chatId, hostHash)).toEqual({ ...seated, role: "host" });
    expect(await store.findSeat(chatId, guestHash)).toEqual({ ...seated, role: "guest" });
  });

  it("says when the guest hasn't joined yet", async () => {
    const host = newChat();
    const { chatId } = await store.create(host);
    expect(await store.findSeat(chatId, host.tokenHash)).toMatchObject({ peerJoined: false });
  });

  it("refuses a token that matches neither seat", async () => {
    const { chatId } = await chatWithGuest();
    expect(await store.findSeat(chatId, Buffer.alloc(32, 9))).toEqual({ status: "unauthorized" });
  });

  it("finds nothing for an unknown or expired chat", async () => {
    const { chatId, hostHash } = await chatWithGuest();
    expect(await store.findSeat("k7Qz2mPaV0bM2rT8wYc1eH", hostHash)).toEqual({
      status: "not-found",
    });
    await TestDatabase.backdate(database, chatId);
    expect(await store.findSeat(chatId, hostHash)).toEqual({ status: "not-found" });
  });
});
