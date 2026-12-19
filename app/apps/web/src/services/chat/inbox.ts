import type { Delivery } from "@whisper-room/protocol";
import type { ChatChannel } from "./chat-channel";
import type { ChatSessions } from "./chat-sessions";
import type { ChatPayload } from "./payload";

import { DisplayName } from "@/utils/display-name";

const DROPPED = "A message couldn't be read and was dropped.";
// A burst of bad messages shows one notice, not one each.
const NOTICE_EVERY_MS = 5_000;

interface DeliverySource {
  onDeliver(listener: (delivery: Delivery) => void): () => void;
}

/** The app's one listener for incoming messages: decrypts each into its chat's session. */
class Inbox {
  constructor(
    private readonly relay: DeliverySource,
    private readonly sessions: ChatSessions,
    // Called when the other person's profile arrives, so the host can send its own back.
    private readonly onPeerProfile: (chatId: string) => void = () => {},
    private readonly clock: () => number = Date.now,
  ) {}

  /** Starts listening for every chat this tab holds; returns a function that stops it. */
  start(): () => void {
    return this.relay.onDeliver((delivery) => this.receive(delivery));
  }

  private receive({ chatId, msgId, envelope }: Delivery): void {
    const session = this.sessions.get(chatId);
    // Already handled: the relay sent it again because the confirmation was lost.
    if (!session || session.seenMsgIds?.includes(msgId)) return;
    const payload = Inbox.open(session.channel, envelope);
    this.sessions.markDelivered(chatId, msgId);
    if (!payload) return this.noticeDropped(chatId);
    if (payload.t === "profile") {
      // Cleaned again here: the other person's app may not be this one.
      this.sessions.setPeer(chatId, { name: DisplayName.clean(payload.name) });
      this.onPeerProfile(chatId);
    }
    if (payload.t === "text") {
      const { id, body, ts } = payload;
      this.sessions.addMessage(chatId, { id, body, ts, from: "them", status: "received" });
    }
  }

  /** Tampered with, or broken on the way: say so, at most once every few seconds. */
  private noticeDropped(chatId: string): void {
    const now = this.clock();
    const messages = this.sessions.get(chatId)?.messages ?? [];
    const recent = messages.some((m) => m.from === "system" && now - m.ts < NOTICE_EVERY_MS);
    if (recent) return;
    const id = `dropped-${now}`;
    this.sessions.addMessage(chatId, {
      id,
      body: DROPPED,
      ts: now,
      from: "system",
      status: "received",
    });
  }

  /** A message that can't be decrypted (tampered or replayed) is dropped, never shown. */
  private static open(channel: ChatChannel, envelope: Delivery["envelope"]): ChatPayload | null {
    try {
      return channel.receive(envelope);
    } catch {
      return null;
    }
  }
}

export { Inbox };
