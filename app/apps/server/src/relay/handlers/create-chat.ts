import type { CreateResult } from "@whisper-room/protocol";
import { ChatId } from "../../chats/chat-id";
import type { CreatePayload } from "../payloads";
import { RelayError } from "../relay-error";

const DEFAULT_LIFETIME_HOURS = 24;
const HOUR = 60 * 60 * 1000;

/** `create`: answers with a new chat id; storing the chat arrives in slice 1, step 7. */
export class CreateChatHandler {
  async handle(payload: CreatePayload): Promise<CreateResult> {
    this.checkLifetime(payload.lifetimeHours);
    const expiresAt = Date.now() + payload.lifetimeHours * HOUR;
    return { chatId: ChatId.generate(), expiresAt };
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
