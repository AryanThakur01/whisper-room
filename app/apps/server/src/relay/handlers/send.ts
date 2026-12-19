import type { Socket } from "socket.io";
import type { SendResult } from "@whisper-room/protocol";
import type { Role } from "../../db/schema";
import type { QueueStore } from "../../queue/queue-store";
import type { Courier } from "../courier";
import type { SendPayload } from "../payloads";
import { RelayError } from "../relay-error";
import type { Seats } from "../seats";

const OTHER_SEAT: Record<Role, Role> = { host: "guest", guest: "host" };

/** `send`: queues a message for the other person and delivers it if they're online. */
export class SendHandler {
  constructor(
    private readonly queue: QueueStore,
    private readonly seats: Seats,
    private readonly courier: Courier,
  ) {}

  async handle(payload: SendPayload, socket: Socket): Promise<SendResult> {
    // Knowing a chat id isn't enough: only a connection holding a seat may send.
    const role = this.seats.roleOf(socket.id, payload.chatId);
    if (!role) throw new RelayError("UNAUTHORIZED", "You don't have a seat in this chat");

    const recipient = OTHER_SEAT[role];
    const outcome = await this.queue.add(payload.chatId, recipient, payload.envelope);
    if (outcome.status === "not-found") {
      throw new RelayError("CHAT_NOT_FOUND", "This chat doesn't exist or has ended");
    }
    if (outcome.status === "full") {
      throw new RelayError("QUEUE_FULL", "Too many messages are waiting for the other person");
    }

    this.courier.deliver(socket, outcome.delivery, recipient);
    return { msgId: outcome.delivery.msgId };
  }
}
