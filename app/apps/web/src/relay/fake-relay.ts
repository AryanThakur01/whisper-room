import { Bytes, type CreateRequest, type CreateResult } from "@whisper-room/protocol";
import type { ChatCreator } from "@/chat/start-chat";

const CHAT_ID_BYTES = 16;
const HOUR = 60 * 60 * 1000;

/** Answers like the relay without a server; replaced by the Socket.IO client in step 5. */
class FakeRelay implements ChatCreator {
  async createChat(request: CreateRequest): Promise<CreateResult> {
    const chatId = Bytes.toBase64Url(Bytes.random(CHAT_ID_BYTES));
    const expiresAt = Date.now() + request.lifetimeHours * HOUR;
    return { chatId, expiresAt };
  }
}

export { FakeRelay };
