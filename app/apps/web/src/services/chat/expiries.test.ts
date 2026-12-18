import { describe, expect, it } from "vitest";
import type { ChatExpired } from "@whisper-room/protocol";
import type { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { Expiries } from "./expiries";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

/** Stands in for the relay connection: the test pushes `expired` by hand. */
class FakeExpiries {
  private listener: ((event: ChatExpired) => void) | null = null;

  onExpired(listener: (event: ChatExpired) => void): () => void {
    this.listener = listener;
    return () => (this.listener = null);
  }

  push(chatId: string): void {
    this.listener?.({ chatId });
  }
}

function tabWithChat() {
  const sessions = new ChatSessions();
  const session = { role: "host" as const, chatId: CHAT_ID, token: "t", expiresAt: 1, peer: null };
  sessions.save({ ...session, messages: [], channel: {} as ChatChannel });
  const relay = new FakeExpiries();
  const stop = new Expiries(relay, sessions).start();
  return { sessions, relay, stop };
}

describe("Expiries", () => {
  it("ends a chat the relay says has expired", () => {
    const { sessions, relay } = tabWithChat();
    relay.push(CHAT_ID);
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(sessions.endReason(CHAT_ID)).toBe("expired");
  });

  it("stops when told to", () => {
    const { sessions, relay, stop } = tabWithChat();
    stop();
    relay.push(CHAT_ID);
    expect(sessions.get(CHAT_ID)).toBeDefined();
  });
});
