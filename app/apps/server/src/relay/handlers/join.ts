import type { Socket } from "socket.io";
import type { JoinResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import { TokenHash } from "../../chats/token-hash";
import type { Courier } from "../courier";
import type { JoinPayload } from "../payloads";
import { RelayError } from "../relay-error";
import type { PresenceNotices } from "../presence";
import type { Seats } from "../seats";

/** `join`: seats the guest, puts them in the chat's room and hands the host their first envelope. */
export class JoinHandler {
  constructor(
    private readonly chats: ChatStore,
    private readonly seats: Seats,
    private readonly courier: Courier,
    private readonly presence: PresenceNotices,
  ) {}

  async handle(payload: JoinPayload, socket: Socket): Promise<JoinResult> {
    const guest = {
      chatId: payload.chatId,
      tokenHash: TokenHash.of(payload.token),
      envelope: payload.envelope,
    };
    const outcome = await this.chats.join(guest);
    if (outcome.status === "not-found") {
      throw new RelayError("CHAT_NOT_FOUND", "This chat doesn't exist or has ended");
    }
    if (outcome.status === "full") {
      throw new RelayError("CHAT_FULL", "This chat already has a guest");
    }

    // The host is online when their connection is already in the chat's room.
    const hostSockets = await socket.nsp.in(payload.chatId).fetchSockets();
    this.seats.take(socket.id, payload.chatId, "guest");
    await socket.join(payload.chatId);
    this.courier.announceJoin(socket, payload.chatId);
    this.presence.online(socket, payload.chatId);
    await this.courier.deliverQueued(socket, payload.chatId, "host");
    return { expiresAt: outcome.expiresAt.getTime(), peerOnline: hostSockets.length > 0 };
  }
}
