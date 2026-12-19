import type { SendRequest } from "@whisper-room/protocol";
import type { ChatSessions } from "./chat-sessions";

interface ProfileSender {
  send(request: SendRequest): Promise<unknown>;
}

/** The host's name goes to the guest once, after the guest's profile has arrived (R39). */
class ProfileReply {
  private readonly inFlight = new Set<string>();

  constructor(
    private readonly relay: ProfileSender,
    private readonly sessions: ChatSessions,
  ) {}

  /** Safe to call any number of times; a failed send is tried again on the next call. */
  async send(chatId: string): Promise<void> {
    const session = this.sessions.get(chatId);
    const due = session?.role === "host" && session.peer !== null && !session.profileSent;
    if (!session || !due || this.inFlight.has(chatId)) return;

    this.inFlight.add(chatId);
    try {
      const envelope = session.channel.send({ t: "profile", name: session.myName ?? "" });
      await this.relay.send({ chatId, envelope });
      this.sessions.markProfileSent(chatId);
    } catch {
      // Not sent: the next resume tries again.
    } finally {
      this.inFlight.delete(chatId);
    }
  }
}

export { ProfileReply };
