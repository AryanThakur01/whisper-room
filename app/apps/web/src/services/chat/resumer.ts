import type { ResumeRequest, ResumeResult } from "@whisper-room/protocol";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import type { ChatSession, ChatSessions } from "./chat-sessions";

// The relay's answers that mean the seat is gone for good; anything else is retried on reconnect.
const SEAT_GONE = new Set(["CHAT_NOT_FOUND", "UNAUTHORIZED"]);

interface SeatRelay {
  resume(request: ResumeRequest): Promise<ResumeResult>;
  onHello(listener: () => void): () => void;
}

/** Reclaims every stored chat's seat each time the relay connects, once chats are loaded. */
class Resumer {
  private connected = false;
  private ready = false;

  constructor(
    private readonly relay: SeatRelay,
    private readonly sessions: ChatSessions,
    private readonly clock: { now(): number } = Date,
    // Called for each chat whose seat was reclaimed, to finish anything left unsent.
    private readonly afterResume: (chatId: string) => void = () => {},
  ) {}

  /** Listens for every (re)connection; returns a function that stops it. */
  start(): () => void {
    return this.relay.onHello(() => {
      this.connected = true;
      if (this.ready) void this.resumeAll();
    });
  }

  /** Called once stored chats are in the store; resumes them now if already connected. */
  async loaded(): Promise<void> {
    this.ready = true;
    if (this.connected) await this.resumeAll();
  }

  private async resumeAll(): Promise<void> {
    await Promise.all(this.sessions.all().map((session) => this.resume(session)));
  }

  private async resume({ chatId, token }: ChatSession): Promise<void> {
    try {
      const { peerOnline } = await this.relay.resume({ chatId, token });
      this.sessions.setPeerOnline(chatId, peerOnline);
      this.afterResume(chatId);
    } catch (error) {
      if (error instanceof RelayRequestError && SEAT_GONE.has(error.code)) {
        this.sessions.endMissing(chatId, this.clock.now());
      }
    }
  }
}

export { Resumer };
