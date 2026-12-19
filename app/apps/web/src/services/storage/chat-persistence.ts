import { ChatChannel, type ChannelSecrets } from "../chat/chat-channel";
import type { ChatMessage, ChatSession, SessionPersistence } from "../chat/chat-sessions";
import type { ChatVault } from "./chat-vault";

/** A session as stored in the vault: everything but the live channel, which is kept as its keys. */
interface StoredChat extends Omit<ChatSession, "channel"> {
  channel: ChannelSecrets;
}

type Vault = Pick<ChatVault<StoredChat>, "put" | "delete" | "list">;

/** Keeps sessions in the vault between page loads; saves of one chat always land in order. */
class ChatPersistence implements SessionPersistence {
  private readonly queues = new Map<string, Promise<void>>();

  constructor(
    private readonly vault: Vault,
    private readonly clock: () => number = Date.now,
  ) {}

  save(session: ChatSession): void {
    const stored = { ...session, channel: session.channel.export() };
    this.enqueue(session.chatId, () => this.vault.put(stored));
  }

  remove(chatId: string): void {
    this.enqueue(chatId, () => this.vault.delete(chatId));
  }

  /** Every saved chat still alive, ready to use; chats whose time is up are deleted. */
  async load(): Promise<ChatSession[]> {
    const stored = await this.vault.list();
    const alive = stored.filter((chat) => chat.expiresAt > this.clock());
    const expired = stored.filter((chat) => chat.expiresAt <= this.clock());
    await Promise.all(expired.map((chat) => this.vault.delete(chat.chatId)));
    return alive.map((chat) => ChatPersistence.revive(chat));
  }

  /** Resolves once every queued save and delete has finished. */
  async flush(): Promise<void> {
    await Promise.all(this.queues.values());
  }

  /** Runs after the chat's previous write, so an older state can never overwrite a newer one. */
  private enqueue(chatId: string, write: () => Promise<void>): void {
    const previous = this.queues.get(chatId) ?? Promise.resolve();
    const next = previous.then(write).catch((error: unknown) => {
      console.error("A chat couldn't be saved:", error instanceof Error ? error.message : error);
    });
    this.queues.set(chatId, next);
  }

  /** A message still "sending" when the page closed was never confirmed, so it shows as not sent. */
  private static revive(chat: StoredChat): ChatSession {
    const unconfirmed = (message: ChatMessage) =>
      message.status === "sending" ? { ...message, status: "failed" as const } : message;
    const messages = chat.messages.map(unconfirmed);
    const channel = ChatChannel.restore(chat.channel);
    // Presence is only known live; the `resume` answer sets it again.
    return { ...chat, messages, channel, peerOnline: false };
  }
}

export { ChatPersistence, type StoredChat };
