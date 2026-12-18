import type { ChatChannel } from "./chat-channel";

interface ChatPeer {
  name: string;
}

/** One message on screen; "received" is the other person's, the rest are this tab's own. */
interface ChatMessage {
  id: string;
  body: string;
  ts: number;
  from: "me" | "them";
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
}

type Listener = () => void;

// Leaving and the other person leaving join these in slice 5.
type EndReason = "expired";

/**
 * This tab's open chats, by chat id; memory only, gone on refresh (technical design section 10.1).
 * Every change replaces the session object, so screens that subscribe can tell something changed.
 */
class ChatSessions {
  private readonly byChatId = new Map<string, ChatSession>();
  private readonly listeners = new Map<string, Set<Listener>>();
  private readonly endReasons = new Map<string, EndReason>();

  save(session: ChatSession): void {
    this.byChatId.set(session.chatId, session);
    this.notify(session.chatId);
  }

  get(chatId: string): ChatSession | undefined {
    return this.byChatId.get(chatId);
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

  /** Every end path wipes the chat's keys and messages; only the reason is kept, for the screen. */
  end(chatId: string, reason: EndReason): void {
    this.byChatId.delete(chatId);
    this.endReasons.set(chatId, reason);
    this.notify(chatId);
  }

  endReason(chatId: string): EndReason | undefined {
    return this.endReasons.get(chatId);
  }

  private update(chatId: string, change: (session: ChatSession) => ChatSession): void {
    const session = this.byChatId.get(chatId);
    if (!session) return;
    this.byChatId.set(chatId, change(session));
    this.notify(chatId);
  }

  private notify(chatId: string): void {
    this.listeners.get(chatId)?.forEach((listener) => listener());
  }
}

export { ChatSessions, type ChatMessage, type ChatPeer, type ChatSession, type EndReason };
