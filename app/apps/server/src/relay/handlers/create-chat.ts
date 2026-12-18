import type { Socket } from "socket.io";
import type { CreateResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import { TokenHash } from "../../chats/token-hash";
import type { CreatePayload } from "../payloads";
import { RelayError } from "../relay-error";
import type { Seats } from "../seats";

const DEFAULT_LIFETIME_HOURS = 24;

/** `create`: saves the chat with its host seat and puts the host in the chat's room. */
export class CreateChatHandler {
  constructor(
    private readonly chats: ChatStore,
    private readonly seats: Seats,
  ) {}

  async handle(payload: CreatePayload, socket: Socket): Promise<CreateResult> {
    this.checkLifetime(payload.lifetimeHours);
    const newChat = {
      bundle: payload.bundle,
      lifetimeHours: payload.lifetimeHours,
      tokenHash: TokenHash.of(payload.token),
    };
    const { chatId, expiresAt } = await this.chats.create(newChat);
    this.seats.take(socket.id, chatId, "host");
    await socket.join(chatId);
    return { chatId, expiresAt: expiresAt.getTime() };
  }

  /** Only the default lifetime until lifetime options arrive (slice 4). */
  private checkLifetime(hours: number): void {
    if (hours === DEFAULT_LIFETIME_HOURS) return;
    throw new RelayError(
      "LIFETIME_NOT_ALLOWED",
      `Lifetime must be ${DEFAULT_LIFETIME_HOURS} hours`,
    );
  }
}
