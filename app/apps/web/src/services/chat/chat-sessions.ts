import type { DoubleRatchet } from "@whisper-room/protocol";
import type { HostSession } from "./host-session";

interface ChatPeer {
  name: string;
}

interface SessionBasics {
  chatId: string;
  token: string;
  expiresAt: number;
  peer: ChatPeer | null;
}

/** The host's chat: its ratchet starts from the guest's first message, inside `channel`. */
interface HostChatSession extends SessionBasics {
  role: "host";
  channel: HostSession;
}

/** The guest's chat: the ratchet is ready from the handshake. */
interface GuestChatSession extends SessionBasics {
  role: "guest";
  ratchet: DoubleRatchet;
}

type ChatSession = HostChatSession | GuestChatSession;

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

export {
  ChatSessions,
  type ChatPeer,
  type ChatSession,
  type GuestChatSession,
  type HostChatSession,
};
