import type { ChatChannel } from "./chat-channel";

interface ChatPeer {
  name: string;
}

/** One message on screen; "system" ones are the app's own notices, such as a dropped message. */
interface ChatMessage {
  id: string;
  body: string;
  ts: number;
  from: "me" | "them" | "system";
  status: "sending" | "sent" | "failed" | "received";
}

/** One open chat in this tab; `channel` encrypts and decrypts for either role. */
interface ChatSession {
  chatId: string;
  role: "host" | "guest";
  token: string;
  expiresAt: number;
  peer: ChatPeer | null;
  messages: ChatMessage[];
  channel: ChatChannel;
  /** The host's share link, kept so the waiting screen can show it again after a refresh. */
  link?: string;
  /** When this browser started or joined the chat; missing on chats saved before it existed. */
  startedAt?: number;
  /** The name this person chose for the chat, sent to the other person inside it. */
  myName?: string;
  /** The relay ids of recent deliveries already handled, so a redelivery is recognised. */
  seenMsgIds?: number[];
  /** Host only: whether the host's own profile has reached the relay. */
  profileSent?: boolean;
  /** Whether the other person's connection is open, as the relay last said; unknown means offline. */
  peerOnline?: boolean;
}

/** A host whose guest hasn't arrived; a guest always has the other person, the host, there. */
function isWaitingForGuest(session: ChatSession): boolean {
  return session.role === "host" && session.peer === null;
}

type Listener = () => void;

/** Where sessions are kept between page loads (the encrypted vault). */
interface SessionPersistence {
  save(session: ChatSession): void;
  remove(chatId: string): void;
}

/** Why a chat ended: its time ran out, I ended it, they ended it, or it vanished with time left. */
type EndReason = "expired" | "left" | "peer-left" | "ended";

/**
 * This browser's chats, by chat id; saved to the encrypted vault once `persistTo` is called.
 * Every change replaces the session object, so screens that subscribe can tell something changed.
 */
class ChatSessions {
  // Redeliveries come right after a reconnect, so the last few hundred ids are plenty.
  private static readonly SEEN_KEPT = 200;
  private readonly byChatId = new Map<string, ChatSession>();
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly allListeners = new Set<Listener>();
  private snapshot: ChatSession[] | null = null;
  private readonly endReasons = new Map<string, EndReason>();
  private persistence: SessionPersistence | null = null;

  /** From now on every change is also saved; sessions loaded before this aren't saved again. */
  persistTo(persistence: SessionPersistence): void {
    this.persistence = persistence;
  }

  save(session: ChatSession): void {
    this.byChatId.set(session.chatId, session);
    this.changed(session);
  }

  /** Every chat this browser holds, in the order they were added. */
  all(): ChatSession[] {
    this.snapshot ??= [...this.byChatId.values()];
    return this.snapshot;
  }

  get(chatId: string): ChatSession | undefined {
    return this.byChatId.get(chatId);
  }

  /** Only a real change is stored, so presence flapping doesn't rewrite the vault. */
  setPeerOnline(chatId: string, online: boolean): void {
    if ((this.byChatId.get(chatId)?.peerOnline ?? false) === online) return;
    this.update(chatId, (session) => ({ ...session, peerOnline: online }));
  }

  /** This browser's own connection dropped, so nobody can be known to be online. */
  markAllOffline(): void {
    this.all().forEach((session) => this.setPeerOnline(session.chatId, false));
  }

  /** Remembers a handled delivery; only the most recent ones are kept. */
  markDelivered(chatId: string, msgId: number): void {
    this.update(chatId, (session) => {
      const seen = [...(session.seenMsgIds ?? []), msgId].slice(-ChatSessions.SEEN_KEPT);
      return { ...session, seenMsgIds: seen };
    });
  }

  markProfileSent(chatId: string): void {
    this.update(chatId, (session) => ({ ...session, profileSent: true }));
  }

  setPeer(chatId: string, peer: ChatPeer): void {
    this.update(chatId, (session) => ({ ...session, peer }));
  }

  addMessage(chatId: string, message: ChatMessage): void {
    this.update(chatId, (session) => ({ ...session, messages: [...session.messages, message] }));
  }

  setStatus(chatId: string, messageId: string, status: ChatMessage["status"]): void {
    const withStatus = (message: ChatMessage) =>
      message.id === messageId ? { ...message, status } : message;
    this.update(chatId, (session) => ({ ...session, messages: session.messages.map(withStatus) }));
  }

  /** Calls `listener` after every change to this chat; returns a function that stops it. */
  subscribe(chatId: string, listener: Listener): () => void {
    const chatListeners = this.listeners.get(chatId) ?? new Set<Listener>();
    chatListeners.add(listener);
    this.listeners.set(chatId, chatListeners);
    return () => chatListeners.delete(listener);
  }

  /** Calls `listener` after any chat changes, starts or ends; returns a function that stops it. */
  subscribeAll(listener: Listener): () => void {
    this.allListeners.add(listener);
    return () => this.allListeners.delete(listener);
  }

  /** Every end path wipes the chat's keys and messages; only the reason is kept, for the screen. */
  end(chatId: string, reason: EndReason): void {
    this.byChatId.delete(chatId);
    this.endReasons.set(chatId, reason);
    this.persistence?.remove(chatId);
    this.notify(chatId);
  }

  /** The relay no longer has this chat: it expired if its time is up, otherwise someone ended it. */
  endMissing(chatId: string, now: number): void {
    const session = this.byChatId.get(chatId);
    if (!session) return;
    this.end(chatId, session.expiresAt <= now ? "expired" : "ended");
  }

  endReason(chatId: string): EndReason | undefined {
    return this.endReasons.get(chatId);
  }

  private update(chatId: string, change: (session: ChatSession) => ChatSession): void {
    const session = this.byChatId.get(chatId);
    if (!session) return;
    const updated = change(session);
    this.byChatId.set(chatId, updated);
    this.changed(updated);
  }

  private changed(session: ChatSession): void {
    this.persistence?.save(session);
    this.notify(session.chatId);
  }

  private notify(chatId: string): void {
    this.snapshot = null;
    this.listeners.get(chatId)?.forEach((listener) => listener());
    this.allListeners.forEach((listener) => listener());
  }
}

export {
  ChatSessions,
  isWaitingForGuest,
  type ChatMessage,
  type ChatPeer,
  type ChatSession,
  type EndReason,
  type SessionPersistence,
};
