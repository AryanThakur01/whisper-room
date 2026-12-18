import type { Delivery } from "@whisper-room/protocol";
import type { ChatChannel } from "./chat-channel";
import type { ChatSessions } from "./chat-sessions";
import type { ChatPayload } from "./payload";

// Names arrive in slice 6; until then everyone is "Guest" (technical design section 7).
const UNNAMED = "Guest";

interface DeliverySource {
  onDeliver(listener: (delivery: Delivery) => void): () => void;
}

/** The app's one listener for incoming messages: decrypts each into its chat's session. */
class Inbox {
  constructor(
    private readonly relay: DeliverySource,
    private readonly sessions: ChatSessions,
  ) {}

  /** Starts listening for every chat this tab holds; returns a function that stops it. */
  start(): () => void {
    return this.relay.onDeliver((delivery) => this.receive(delivery));
  }

  private receive({ chatId, envelope }: Delivery): void {
    const session = this.sessions.get(chatId);
    if (!session) return;
    const payload = Inbox.open(session.channel, envelope);
    if (payload?.t === "profile") {
      this.sessions.setPeer(chatId, { name: payload.name || UNNAMED });
    }
    if (payload?.t === "text") {
      const { id, body, ts } = payload;
      this.sessions.addMessage(chatId, { id, body, ts, from: "them", status: "received" });
    }
  }

  /** A message that can't be decrypted (tampered or replayed) is dropped, never shown. */
  private static open(channel: ChatChannel, envelope: Delivery["envelope"]): ChatPayload | null {
    try {
      return channel.receive(envelope);
    } catch {
      return null;
    }
  }
}

export { Inbox };
