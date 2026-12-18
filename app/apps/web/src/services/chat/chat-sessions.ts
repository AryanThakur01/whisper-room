import type { ChatChannel } from "./chat-channel";

interface ChatPeer {
  name: string;
}

/** One open chat in this tab; `channel` encrypts and decrypts for either role. */
interface ChatSession {
  chatId: string;
  role: "host" | "guest";
  token: string;
  expiresAt: number;
  peer: ChatPeer | null;
  channel: ChatChannel;
}

/** This tab's open chats, by chat id; memory only, gone on refresh (technical design section 10.1). */
class ChatSessions {
  private readonly byChatId = new Map<string, ChatSession>();

  save(session: ChatSession): void {
    this.byChatId.set(session.chatId, session);
  }

  get(chatId: string): ChatSession | undefined {
    return this.byChatId.get(chatId);
  }

  setPeer(chatId: string, peer: ChatPeer): void {
    const session = this.byChatId.get(chatId);
    if (session) session.peer = peer;
  }

  /** Every end path (leave, peer left, expired) wipes the chat's keys from memory. */
  end(chatId: string): void {
    this.byChatId.delete(chatId);
  }
}

export { ChatSessions, type ChatPeer, type ChatSession };
