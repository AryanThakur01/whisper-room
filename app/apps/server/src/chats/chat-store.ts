import { timingSafeEqual } from "node:crypto";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import type { BundleJson, EnvelopeJson } from "@whisper-room/protocol";
import type { Db } from "../db/database";
import { chats, participants, queuedMessages } from "../db/schema";

export interface NewChat {
  bundle: BundleJson;
  lifetimeHours: number;
  tokenHash: Buffer;
}

export interface SavedChat {
  chatId: string;
  expiresAt: Date;
}

export interface NewGuest {
  chatId: string;
  tokenHash: Buffer;
  envelope: EnvelopeJson;
}

export type JoinOutcome =
  { status: "joined"; expiresAt: Date } | { status: "not-found" } | { status: "full" };

export type SeatLookup =
  | { status: "seated"; role: "host" | "guest"; expiresAt: Date; peerJoined: boolean }
  | { status: "not-found" }
  | { status: "unauthorized" };

export interface ChatBundle {
  bundle: BundleJson;
  expiresAt: Date;
  hasGuest: boolean;
}

/** Chat rows in Postgres (database schema section 4). */
export class ChatStore {
  constructor(private readonly db: Db) {}

  /** Saves the chat and its host seat together: both or neither. */
  create(chat: NewChat): Promise<SavedChat> {
    // Postgres's clock, so expiry matches created_at exactly whichever server runs this.
    const expiresAt = sql`now() + make_interval(hours => ${chat.lifetimeHours})`;
    const chatRow = { hostBundle: chat.bundle, lifetimeHours: chat.lifetimeHours, expiresAt };
    const saved = { chatId: chats.id, expiresAt: chats.expiresAt };

    return this.db.transaction(async (tx) => {
      const [row] = await tx.insert(chats).values(chatRow).returning(saved);
      if (!row?.expiresAt) throw new Error("Chat was saved without an expiry");
      const hostSeat = { chatId: row.chatId, role: "host" as const, tokenHash: chat.tokenHash };
      await tx.insert(participants).values(hostSeat);
      return { chatId: row.chatId, expiresAt: row.expiresAt };
    });
  }

  /** A live chat's bundle and whether a guest holds its seat; null when missing or expired. */
  async findBundle(chatId: string): Promise<ChatBundle | null> {
    const guestSeat = and(eq(participants.chatId, chats.id), eq(participants.role, "guest"));
    const liveChat = and(eq(chats.id, chatId), gt(chats.expiresAt, sql`now()`));
    const columns = {
      bundle: chats.hostBundle,
      expiresAt: chats.expiresAt,
      guest: participants.role,
    };

    const [row] = await this.db
      .select(columns)
      .from(chats)
      .leftJoin(participants, guestSeat)
      .where(liveChat);
    if (!row?.expiresAt) return null;
    return { bundle: row.bundle, expiresAt: row.expiresAt, hasGuest: row.guest !== null };
  }

  /** Which seat of a live chat this token hash holds, compared in constant time. */
  async findSeat(chatId: string, tokenHash: Buffer): Promise<SeatLookup> {
    const liveChat = and(eq(chats.id, chatId), gt(chats.expiresAt, sql`now()`));
    const columns = {
      role: participants.role,
      tokenHash: participants.tokenHash,
      expiresAt: chats.expiresAt,
    };
    const seats = await this.db
      .select(columns)
      .from(participants)
      .innerJoin(chats, eq(participants.chatId, chats.id))
      .where(liveChat);
    const expiresAt = seats[0]?.expiresAt;
    if (!expiresAt) return { status: "not-found" };

    const mine = seats.find((seat) => timingSafeEqual(seat.tokenHash, tokenHash));
    if (!mine) return { status: "unauthorized" };
    return { status: "seated", role: mine.role, expiresAt, peerJoined: seats.length === 2 };
  }

  /** Seats the guest, retires the one-time prekey and queues the first envelope for the host. */
  join(guest: NewGuest): Promise<JoinOutcome> {
    const liveChat = and(eq(chats.id, guest.chatId), gt(chats.expiresAt, sql`now()`));
    const guestSeat = and(eq(participants.chatId, guest.chatId), eq(participants.role, "guest"));

    return this.db.transaction(async (tx) => {
      // Locks the chat row, so a second join on the same chat waits for this one to finish.
      const [chat] = await tx.select().from(chats).where(liveChat).for("update");
      if (!chat?.expiresAt) return { status: "not-found" };

      const [seated] = await tx.select().from(participants).where(guestSeat);
      if (seated) {
        const sameGuest = timingSafeEqual(seated.tokenHash, guest.tokenHash);
        return sameGuest ? { status: "joined", expiresAt: chat.expiresAt } : { status: "full" };
      }

      const { oneTimePreKey: _used, ...bundleWithoutOneTimeKey } = chat.hostBundle;
      const seat = { chatId: chat.id, role: "guest" as const, tokenHash: guest.tokenHash };
      const firstMessage = {
        chatId: chat.id,
        recipientRole: "host" as const,
        envelope: guest.envelope,
      };
      await tx.insert(participants).values(seat);
      await tx
        .update(chats)
        .set({ hostBundle: bundleWithoutOneTimeKey })
        .where(eq(chats.id, chat.id));
      await tx.insert(queuedMessages).values(firstMessage);
      return { status: "joined", expiresAt: chat.expiresAt };
    });
  }

  /** Deletes one chat; its seats and queued messages go with it. */
  async delete(chatId: string): Promise<void> {
    await this.db.delete(chats).where(eq(chats.id, chatId));
  }

  /** Deletes every chat whose time is up; seats and queued messages go with it. Returns their ids. */
  async deleteExpired(): Promise<string[]> {
    const expired = lte(chats.expiresAt, sql`now()`);
    const deleted = await this.db.delete(chats).where(expired).returning({ id: chats.id });
    return deleted.map((chat) => chat.id);
  }
}
