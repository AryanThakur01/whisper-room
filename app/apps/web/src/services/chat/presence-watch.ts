import type { Presence } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";

interface PresenceSource {
  onPresence(listener: (event: Presence) => void): () => void;
  onDisconnect(listener: () => void): () => void;
}

/** Keeps each chat's Online or Offline up to date from the relay's pushes. */
class PresenceWatch {
  constructor(
    private readonly relay: PresenceSource,
    private readonly sessions: ChatSessions,
  ) {}

  /** Starts listening for every chat; returns a function that stops it. */
  start(): () => void {
    const stopPresence = this.relay.onPresence(({ chatId, peer }) =>
      this.sessions.setPeerOnline(chatId, peer === "online"),
    );
    const stopDisconnect = this.relay.onDisconnect(() => this.sessions.markAllOffline());
    return () => {
      stopPresence();
      stopDisconnect();
    };
  }
}

export { PresenceWatch };
