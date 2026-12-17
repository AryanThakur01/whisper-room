import type { GetBundleResult } from "@whisper-room/protocol";
import type { ChatStore } from "../../chats/chat-store";
import type { GetBundlePayload } from "../payloads";
import { RelayError } from "../relay-error";

/** `get_bundle`: the host's public keys for a guest about to join (technical design section 9.2). */
export class GetBundleHandler {
  constructor(private readonly chats: ChatStore) {}

  async handle(payload: GetBundlePayload): Promise<GetBundleResult> {
    const chat = await this.chats.findBundle(payload.chatId);
    if (!chat) throw new RelayError("CHAT_NOT_FOUND", "This chat doesn't exist or has ended");
    if (chat.hasGuest) throw new RelayError("CHAT_FULL", "This chat already has a guest");
    return { bundle: chat.bundle, expiresAt: chat.expiresAt.getTime() };
  }
}
