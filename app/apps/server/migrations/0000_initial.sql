CREATE TABLE "chats" (
	"id" text PRIMARY KEY NOT NULL,
	"host_bundle" jsonb NOT NULL,
	"lifetime_hours" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	CONSTRAINT "chats_lifetime_positive" CHECK ("chats"."lifetime_hours" > 0),
	CONSTRAINT "chats_expires_after_created" CHECK ("chats"."expires_at" > "chats"."created_at")
);
--> statement-breakpoint
CREATE TABLE "participants" (
	"chat_id" text NOT NULL,
	"role" text NOT NULL,
	"token_hash" "bytea" NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone,
	CONSTRAINT "participants_chat_id_role_pk" PRIMARY KEY("chat_id","role"),
	CONSTRAINT "participants_role" CHECK ("participants"."role" IN ('host', 'guest')),
	CONSTRAINT "participants_token_hash_length" CHECK (octet_length("participants"."token_hash") = 32)
);
--> statement-breakpoint
CREATE TABLE "queued_messages" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "queued_messages_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"chat_id" text NOT NULL,
	"recipient_role" text NOT NULL,
	"envelope" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "queued_messages_recipient_role" CHECK ("queued_messages"."recipient_role" IN ('host', 'guest'))
);
--> statement-breakpoint
ALTER TABLE "participants" ADD CONSTRAINT "participants_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "queued_messages" ADD CONSTRAINT "queued_messages_chat_id_chats_id_fk" FOREIGN KEY ("chat_id") REFERENCES "public"."chats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "chats_expires_at_idx" ON "chats" USING btree ("expires_at") WHERE "chats"."expires_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "queued_messages_recipient_idx" ON "queued_messages" USING btree ("chat_id","recipient_role","id");