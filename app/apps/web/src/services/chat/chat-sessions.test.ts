import { describe, expect, it } from "vitest";
import { HostKeys } from "@whisper-room/protocol";
import { ChatSessions, type ChatSession } from "./chat-sessions";
import { ChatChannel } from "./chat-channel";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

function hostSession(): ChatSession {
  const channel = ChatChannel.forHost(HostKeys.generate());
  return { role: "host", chatId: CHAT_ID, token: "t", expiresAt: 1, peer: null, channel };
}

describe("ChatSessions", () => {
  it("keeps a session by chat id", () => {
    const sessions = new ChatSessions();
    const session = hostSession();
    sessions.save(session);
    expect(sessions.get(CHAT_ID)).toBe(session);
  });

  it("has nothing for an unknown chat", () => {
    expect(new ChatSessions().get(CHAT_ID)).toBeUndefined();
  });

  it("records who the other person is", () => {
    const sessions = new ChatSessions();
    sessions.save(hostSession());
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    expect(sessions.get(CHAT_ID)?.peer).toEqual({ name: "Guest" });
  });

  it("forgets a chat completely when it ends", () => {
    const sessions = new ChatSessions();
    sessions.save(hostSession());
    sessions.end(CHAT_ID);
    expect(sessions.get(CHAT_ID)).toBeUndefined();
  });
});
