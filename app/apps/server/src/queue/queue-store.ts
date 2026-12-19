import { and, asc, count, eq, gt, sql } from "drizzle-orm";
import type { Delivery, EnvelopeJson } from "@whisper-room/protocol";
import type { Db } from "../db/database";
import { chats, queuedMessages, type Role } from "../db/schema";

export type QueueOutcome =
  { status: "queued"; delivery: Delivery } | { status: "not-found" } | { status: "full" };

/** Encrypted messages waiting for their recipient (database schema section 2.3). */
export class QueueStore {
  // API spec section 6: QUEUE_FULL once this many wait for one person.
  static readonly MAX_PER_RECIPIENT = 500;

  constructor(
    private readonly db: Db,
    private readonly maxPerRecipient = QueueStore.MAX_PER_RECIPIENT,
  ) {}

  /** Queues a message while the chat is alive and the recipient's queue has room. */
  add(chatId: string, recipientRole: Role, envelope: EnvelopeJson): Promise<QueueOutcome> {
    const liveChat = and(eq(chats.id, chatId), gt(chats.expiresAt, sql`now()`));
    const theirs = and(
      eq(queuedMessages.chatId, chatId),
      eq(queuedMessages.recipientRole, recipientRole),
    );
    const message = { chatId, recipientRole, envelope };

    return this.db.transaction(async (tx) => {
      // Locks the chat row: messages to one chat go in one at a time, so the count is exact,
      // and the expiry job can't delete the chat meanwhile.
      const [chat] = await tx.select({ id: chats.id }).from(chats).where(liveChat).for("update");
      if (!chat) return { status: "not-found" };
      const [waiting] = await tx.select({ total: count() }).from(queuedMessages).where(theirs);
      if ((waiting?.total ?? 0) >= this.maxPerRecipient) return { status: "full" };
      const [row] = await tx.insert(queuedMessages).values(message).returning();
      if (!row) throw new Error("A queued message was saved without an id");
      return { status: "queued", delivery: { chatId, msgId: row.id, envelope } };
    });
  }

  /** Everything waiting for one person in one chat, oldest first. */
  async forRecipient(chatId: string, role: Role): Promise<Delivery[]> {
    const theirs = and(eq(queuedMessages.chatId, chatId), eq(queuedMessages.recipientRole, role));
    const columns = {
      chatId: queuedMessages.chatId,
      msgId: queuedMessages.id,
      envelope: queuedMessages.envelope,
    };
    return this.db
      .select(columns)
      .from(queuedMessages)
      .where(theirs)
      .orderBy(asc(queuedMessages.id));
  }

  /** Deletes a delivered message; the role check means people only delete their own. */
  async remove(msgId: number, chatId: string, role: Role): Promise<void> {
    const ownMessage = and(
      eq(queuedMessages.id, msgId),
      eq(queuedMessages.chatId, chatId),
      eq(queuedMessages.recipientRole, role),
    );
    await this.db.delete(queuedMessages).where(ownMessage);
  }
}
