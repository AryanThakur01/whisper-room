import type { ChatExpired } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";

interface ExpirySource {
  onExpired(listener: (event: ChatExpired) => void): () => void;
}

/** Ends a chat the moment the relay says its time ran out, wiping its keys and messages. */
class Expiries {
  constructor(
    private readonly relay: ExpirySource,
    private readonly sessions: ChatSessions,
  ) {}

  /** Starts listening for every chat this tab holds; returns a function that stops it. */
  start(): () => void {
    return this.relay.onExpired(({ chatId }) => this.sessions.end(chatId, "expired"));
  }
}

export { Expiries };
