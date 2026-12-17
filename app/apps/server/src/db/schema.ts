import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  customType,
  index,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { BundleJson, EnvelopeJson } from "@whisper-room/protocol";
import { ChatId } from "../chats/chat-id";

export type Role = "host" | "guest";

// Timestamps keep their time zone and are read back as JavaScript Dates.
const moment = { withTimezone: true, mode: "date" } as const;

// Postgres stores raw bytes as bytea; Drizzle has no built-in for it, so we declare it once.
const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** One chat: the host's public bundle and when it expires (database schema section 2.1). */
export const chats = pgTable(
  "chats",
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => ChatId.generate()),
    hostBundle: jsonb("host_bundle").$type<BundleJson>().notNull(),
    lifetimeHours: smallint("lifetime_hours").notNull(),
    createdAt: timestamp("created_at", moment).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", moment),
  },
  (table) => [
    check("chats_lifetime_positive", sql`${table.lifetimeHours} > 0`),
    check("chats_expires_after_created", sql`${table.expiresAt} > ${table.createdAt}`),
    index("chats_expires_at_idx")
      .on(table.expiresAt)
      .where(sql`${table.expiresAt} IS NOT NULL`),
  ],
);

/** The host and guest seats of a chat; the token itself is never stored (section 2.2). */
export const participants = pgTable(
  "participants",
  {
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    role: text().$type<Role>().notNull(),
    tokenHash: bytea("token_hash").notNull(),
    joinedAt: timestamp("joined_at", moment).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", moment),
  },
  (table) => [
    primaryKey({ columns: [table.chatId, table.role] }),
    check("participants_role", sql`${table.role} IN ('host', 'guest')`),
    check("participants_token_hash_length", sql`octet_length(${table.tokenHash}) = 32`),
  ],
);

/** Encrypted envelopes waiting for their recipient, deleted once delivered (section 2.3). */
export const queuedMessages = pgTable(
  "queued_messages",
  {
    id: bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    recipientRole: text("recipient_role").$type<Role>().notNull(),
    envelope: jsonb().$type<EnvelopeJson>().notNull(),
    createdAt: timestamp("created_at", moment).notNull().defaultNow(),
  },
  (table) => [
    check("queued_messages_recipient_role", sql`${table.recipientRole} IN ('host', 'guest')`),
    index("queued_messages_recipient_idx").on(table.chatId, table.recipientRole, table.id),
  ],
);
