import type { LeaveRequest } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";

interface ChatLeaver {
  leave(request: LeaveRequest): Promise<unknown>;
}

/** End chat: the relay deletes it for both people first; only then is it wiped here. */
class EndChat {
  constructor(
    private readonly relay: ChatLeaver,
    private readonly sessions: ChatSessions,
  ) {}

  /** Throws when the relay can't be reached, leaving the chat as it was. */
  async run(chatId: string): Promise<void> {
    const session = this.sessions.get(chatId);
    if (!session) return;
    await this.relay.leave({ chatId, token: session.token });
    this.sessions.end(chatId, "left");
  }
}

export { EndChat };
