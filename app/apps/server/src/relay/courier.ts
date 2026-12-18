import type { Socket } from "socket.io";
import type { Delivery } from "@whisper-room/protocol";
import type { Role } from "../db/schema";
import type { QueueStore } from "../queue/queue-store";

// API spec section 3: an unconfirmed message stays queued and is delivered again later.
const CONFIRM_TIMEOUT_MS = 10_000;

/** Pushes events to the other person in a chat: everyone in the room except the sender. */
export class Courier {
  constructor(private readonly queue: QueueStore) {}

  announceJoin(from: Socket, chatId: string): void {
    from.to(chatId).emit("peer_joined", { chatId });
  }

  /** Sends each queued message for `role`; a message is deleted only once its recipient confirms. */
  async deliverQueued(from: Socket, chatId: string, role: Role): Promise<void> {
    const deliveries = await this.queue.forRecipient(chatId, role);
    deliveries.forEach((delivery) => this.deliver(from, delivery, role));
  }

  /** Pushes one message; it's deleted only once its recipient confirms. */
  deliver(from: Socket, delivery: Delivery, role: Role): void {
    const recipients = from.to(delivery.chatId).timeout(CONFIRM_TIMEOUT_MS);
    recipients.emit("deliver", delivery, (error: Error | null, confirmations: unknown[]) => {
      if (error || confirmations.length === 0) return;
      void this.queue.remove(delivery.msgId, delivery.chatId, role);
    });
  }
}
