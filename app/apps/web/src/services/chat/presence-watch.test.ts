// @vitest-environment node
import { describe, expect, it } from "vitest";
import { HostKeys, type Presence } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { PresenceWatch } from "./presence-watch";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

/** Stands in for the relay: the test pushes presence and drops the connection by hand. */
class FakeRelay {
  presence: ((event: Presence) => void) | null = null;
  disconnect: (() => void) | null = null;

  onPresence(listener: (event: Presence) => void): () => void {
    this.presence = listener;
    return () => (this.presence = null);
  }

  onDisconnect(listener: () => void): () => void {
    this.disconnect = listener;
    return () => (this.disconnect = null);
  }
}

function setUp() {
  const sessions = new ChatSessions();
  const channel = ChatChannel.forHost(HostKeys.generate());
  const session = { chatId: CHAT_ID, role: "host" as const, token: "t", expiresAt: 1 };
  sessions.save({ ...session, peer: { name: "Guest" }, messages: [], channel });
  const relay = new FakeRelay();
  new PresenceWatch(relay, sessions).start();
  return { relay, sessions };
}

describe("PresenceWatch", () => {
  it("follows the relay's presence pushes", () => {
    const { relay, sessions } = setUp();
    relay.presence?.({ chatId: CHAT_ID, peer: "online" });
    expect(sessions.get(CHAT_ID)?.peerOnline).toBe(true);
    relay.presence?.({ chatId: CHAT_ID, peer: "offline" });
    expect(sessions.get(CHAT_ID)?.peerOnline).toBe(false);
  });

  it("ignores presence for a chat this browser doesn't hold", () => {
    const { relay, sessions } = setUp();
    relay.presence?.({ chatId: "unknown", peer: "online" });
    expect(sessions.all()).toHaveLength(1);
  });

  it("shows everyone offline once this browser's own connection drops", () => {
    const { relay, sessions } = setUp();
    relay.presence?.({ chatId: CHAT_ID, peer: "online" });
    relay.disconnect?.();
    expect(sessions.get(CHAT_ID)?.peerOnline).toBe(false);
  });
});
