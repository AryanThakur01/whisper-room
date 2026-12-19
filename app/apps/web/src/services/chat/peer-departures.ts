import type { PeerLeft } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";

interface DepartureSource {
  onPeerLeft(listener: (event: PeerLeft) => void): () => void;
}

/** Wipes a chat the moment the other person ends it. */
class PeerDepartures {
  constructor(
    private readonly relay: DepartureSource,
    private readonly sessions: ChatSessions,
  ) {}

  /** Starts listening for every chat; returns a function that stops it. */
  start(): () => void {
    return this.relay.onPeerLeft(({ chatId }) => this.sessions.end(chatId, "peer-left"));
  }
}

export { PeerDepartures };
