import type { Socket } from "socket.io";
import type { JoinResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import { TokenHash } from "../../chats/token-hash";
import type { JoinPayload } from "../payloads";
import { RelayError } from "../relay-error";

/** `join`: seats the guest, queues their first envelope and puts them in the chat's room. */
export class JoinHandler {
  constructor(private readonly chats: ChatStore) {}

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
    await socket.join(payload.chatId);
    return { expiresAt: outcome.expiresAt.getTime(), peerOnline: hostSockets.length > 0 };
  }
}
