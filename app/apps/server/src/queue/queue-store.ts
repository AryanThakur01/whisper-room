import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { Delivery, EnvelopeJson } from "@whisper-room/protocol";
import type { Db } from "../db/database";
import { chats, queuedMessages, type Role } from "../db/schema";

/** Encrypted messages waiting for their recipient (database schema section 2.3). */
export class QueueStore {
  constructor(private readonly db: Db) {}

  /** Queues a message while the chat is alive; null when it's missing or expired. */
  add(chatId: string, recipientRole: Role, envelope: EnvelopeJson): Promise<Delivery | null> {
    const liveChat = and(eq(chats.id, chatId), gt(chats.expiresAt, sql`now()`));
    const message = { chatId, recipientRole, envelope };

    return this.db.transaction(async (tx) => {
      // A shared lock: the expiry job can't delete the chat while this message goes in.
      const [chat] = await tx.select({ id: chats.id }).from(chats).where(liveChat).for("share");
      if (!chat) return null;
      const [row] = await tx.insert(queuedMessages).values(message).returning();
      return row ? { chatId, msgId: row.id, envelope } : null;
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
