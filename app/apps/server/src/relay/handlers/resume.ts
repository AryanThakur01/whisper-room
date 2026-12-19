import type { Socket } from "socket.io";
import type { ResumeResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import { TokenHash } from "../../chats/token-hash";
import type { Courier } from "../courier";
import type { ResumePayload } from "../payloads";
import { RelayError } from "../relay-error";
import type { PresenceNotices } from "../presence";
import type { Seats } from "../seats";

/** `resume`: a reloaded or reconnected tab reclaims its seat with its token (API spec section 4). */
export class ResumeHandler {
  constructor(
    private readonly chats: ChatStore,
    private readonly seats: Seats,
    private readonly courier: Courier,
    private readonly presence: PresenceNotices,
  ) {}

  async handle(payload: ResumePayload, socket: Socket): Promise<ResumeResult> {
    const seat = await this.chats.findSeat(payload.chatId, TokenHash.of(payload.token));
    if (seat.status === "not-found") {
      throw new RelayError("CHAT_NOT_FOUND", "This chat doesn't exist or has ended");
    }
    if (seat.status === "unauthorized") {
      throw new RelayError("UNAUTHORIZED", "This token doesn't hold a seat in this chat");
    }

    // The other person is online when a connection is already in the room.
    const others = await socket.nsp.in(payload.chatId).fetchSockets();
    this.seats.take(socket.id, payload.chatId, seat.role);
    await socket.join(payload.chatId);
    this.presence.online(socket, payload.chatId);
    // Not awaited: the queue is read from the database, so deliveries follow the answer.
    void this.courier.deliverQueuedTo(socket, payload.chatId, seat.role);
    return {
      role: seat.role,
      expiresAt: seat.expiresAt.getTime(),
      peerJoined: seat.peerJoined,
      peerOnline: others.some((other) => other.id !== socket.id),
    };
  }
}
