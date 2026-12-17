import { sql } from "drizzle-orm";
import type { BundleJson } from "@whisper-room/protocol";
import type { Db } from "../db/database";
import { chats, participants } from "../db/schema";

export interface NewChat {
  bundle: BundleJson;
  lifetimeHours: number;
  tokenHash: Buffer;
}

export interface SavedChat {
  chatId: string;
  expiresAt: Date;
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
}
