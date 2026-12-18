// Technical design section 9.2: the expiry job runs every 60 seconds.
const DEFAULT_INTERVAL_MS = 60_000;

interface ExpiredChats {
  deleteExpired(): Promise<string[]>;
}

/** Deletes chats whose time is up and tells anyone still connected (B38). */
export class ExpiryJob {
  constructor(
    private readonly chats: ExpiredChats,
    private readonly notify: (chatId: string) => void,
    private readonly intervalMs = DEFAULT_INTERVAL_MS,
  ) {}

  /** Runs on a timer; returns a function that stops it. */
  start(): () => void {
    const timer = setInterval(() => void this.runSafely(), this.intervalMs);
    return () => clearInterval(timer);
  }

  async runOnce(): Promise<void> {
    const expired = await this.chats.deleteExpired();
    expired.forEach((chatId) => this.notify(chatId));
  }

  /** A failed run is logged and retried next time; it never takes the relay down. */
  private async runSafely(): Promise<void> {
    try {
      await this.runOnce();
    } catch (error) {
      console.error("Expiry run failed:", error instanceof Error ? error.message : error);
    }
  }
}
