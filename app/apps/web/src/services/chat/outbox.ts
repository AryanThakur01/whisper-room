import type { SendRequest, SendResult } from "@whisper-room/protocol";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import type { ChatSessions } from "./chat-sessions";

interface MessageSender {
  send(request: SendRequest): Promise<SendResult>;
}

/** This tab's outgoing messages: shown as "sending" at once, then "sent" or "failed". */
class Outbox {
  constructor(
    private readonly relay: MessageSender,
    private readonly sessions: ChatSessions,
    private readonly clock: () => number = Date.now,
    private readonly newId: () => string = () => crypto.randomUUID(),
  ) {}

  async send(chatId: string, body: string): Promise<void> {
    const session = this.sessions.get(chatId);
    if (!session) return;
    const id = this.newId();
    const ts = this.clock();
    this.sessions.addMessage(chatId, { id, body, ts, from: "me", status: "sending" });

    try {
      const envelope = session.channel.send({ t: "text", id, body, ts });
      await this.relay.send({ chatId, envelope });
      this.sessions.setStatus(chatId, id, "sent");
    } catch (error) {
      this.sessions.setStatus(chatId, id, "failed");
      // The other person ended it, or its time ran out, while this browser didn't hear.
      const gone = error instanceof RelayRequestError && error.code === "CHAT_NOT_FOUND";
      if (gone) this.sessions.endMissing(chatId, this.clock());
    }
  }
}

export { Outbox };
