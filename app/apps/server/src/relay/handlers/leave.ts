import type { Socket } from "socket.io";
import type { LeaveResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import { TokenHash } from "../../chats/token-hash";
import type { Role } from "../../db/schema";
import type { LeavePayload } from "../payloads";
import { RelayError } from "../relay-error";
import type { Seats } from "../seats";

const OTHER_SEAT: Record<Role, Role> = { host: "guest", guest: "host" };

/** `leave`: End chat. Deletes the chat for both people and tells the other one (B16). */
export class LeaveHandler {
  constructor(
    private readonly chats: ChatStore,
    private readonly seats: Seats,
  ) {}

  // By token, not by this connection's seat, so it works before `resume` has finished.
  async handle(payload: LeavePayload, socket: Socket): Promise<LeaveResult> {
    const seat = await this.chats.findSeat(payload.chatId, TokenHash.of(payload.token));
    // Already gone (both ended it at once, or it expired): the person's wish is met.
    if (seat.status === "not-found") return {};
    if (seat.status === "unauthorized") {
      throw new RelayError("UNAUTHORIZED", "This token doesn't hold a seat in this chat");
    }

    await this.chats.delete(payload.chatId);
    const room = socket.nsp.in(payload.chatId);
    const inRoom = await room.fetchSockets();
    const otherSeat = OTHER_SEAT[seat.role];
    inRoom
      .filter((other) => this.seats.roleOf(other.id, payload.chatId) === otherSeat)
      .forEach((other) => other.emit("peer_left", { chatId: payload.chatId }));
    // Out of the room, so a later disconnect sends no presence for a deleted chat.
    room.socketsLeave(payload.chatId);
    return {};
  }
}
