import type { Namespace, Socket } from "socket.io";
import type { Role } from "../db/schema";
import type { Seats } from "./seats";

/** `presence` pushes: the other person hears when a seat's connection opens or closes. */
export class PresenceNotices {
  constructor(private readonly seats: Seats) {}

  /** After `join` or `resume`: everyone else in the chat hears this seat is online. */
  online(socket: Socket, chatId: string): void {
    socket.to(chatId).emit("presence", { chatId, peer: "online" });
  }

  /**
   * After a connection closes: offline in each chat it held, unless another connection
   * already holds that seat (a reconnect can arrive before the old connection times out).
   */
  async closed(relay: Namespace, held: ReadonlyMap<string, Role>): Promise<void> {
    for (const [chatId, role] of held) {
      const remaining = await relay.in(chatId).fetchSockets();
      const seatStillHeld = remaining.some((other) => this.seats.roleOf(other.id, chatId) === role);
      if (!seatStillHeld) relay.to(chatId).emit("presence", { chatId, peer: "offline" });
    }
  }
}
