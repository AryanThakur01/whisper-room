import type { Delivery } from "@whisper-room/protocol";
import { HostSession } from "./host-session";
import type { ChatPayload } from "./payload";
import type { HostedChat } from "./start-chat";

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
  constructor(private readonly relay: DeliverySource) {}

  /** Starts watching; call the returned function to stop. */
  watch(
    chat: Pick<HostedChat, "chatId" | "hostKeys">,
    onGuest: (guest: Guest) => void,
  ): () => void {
    const session = new HostSession(chat.hostKeys);
    return this.relay.onDeliver((delivery) => {
      if (delivery.chatId !== chat.chatId) return;
      const payload = HostInbox.open(session, delivery);
      if (payload?.t === "profile") onGuest({ name: payload.name || UNNAMED });
    });
  }

  /** A message that can't be decrypted (tampered or replayed) is dropped, never shown. */
  private static open(session: HostSession, delivery: Delivery): ChatPayload | null {
    try {
      return session.receive(delivery.envelope);
    } catch {
      return null;
    }
  }
}

export { HostInbox, type Guest };
