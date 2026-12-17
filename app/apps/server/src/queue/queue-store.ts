import { and, asc, eq } from "drizzle-orm";
import type { Delivery } from "@whisper-room/protocol";
import type { Db } from "../db/database";
import { queuedMessages, type Role } from "../db/schema";

/** Encrypted messages waiting for their recipient (database schema section 2.3). */
export class QueueStore {
  constructor(private readonly db: Db) {}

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
