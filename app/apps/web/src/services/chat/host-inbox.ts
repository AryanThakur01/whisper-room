import type { Delivery } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";
import type { HostSession } from "./host-session";
import type { ChatPayload } from "./payload";

// Names arrive in slice 6; until then everyone is "Guest" (technical design section 7).
const UNNAMED = "Guest";

interface DeliverySource {
  onDeliver(listener: (delivery: Delivery) => void): () => void;
}

interface Guest {
  name: string;
}

/** The host's incoming messages for one chat, decrypted; reports the guest once they're in. */
class HostInbox {
  constructor(
    private readonly relay: DeliverySource,
    private readonly sessions: ChatSessions,
  ) {}

  /** Starts watching; call the returned function to stop. */
  watch(chat: { chatId: string }, onGuest: (guest: Guest) => void): () => void {
    return this.relay.onDeliver((delivery) => {
      const session = this.sessions.get(delivery.chatId);
      if (delivery.chatId !== chat.chatId || session?.role !== "host") return;
      const payload = HostInbox.open(session.channel, delivery);
      if (payload?.t !== "profile") return;
      const guest = { name: payload.name || UNNAMED };
      this.sessions.setPeer(chat.chatId, guest);
      onGuest(guest);
    });
  }

  /** A message that can't be decrypted (tampered or replayed) is dropped, never shown. */
  private static open(channel: HostSession, delivery: Delivery): ChatPayload | null {
    try {
      return channel.receive(delivery.envelope);
    } catch {
      return null;
    }
  }
}

export { HostInbox, type Guest };
