import { describe, expect, it, vi } from "vitest";
import { HostKeys } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions, type ChatMessage, type ChatSession } from "./chat-sessions";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const HELLO: ChatMessage = { id: "m1", body: "hello", ts: 1, from: "me", status: "sending" };

function hostSession(chatId = CHAT_ID): ChatSession {
  const channel = ChatChannel.forHost(HostKeys.generate());
  return { role: "host", chatId, token: "t", expiresAt: 1, peer: null, messages: [], channel };
}

function storeWithChat() {
  const sessions = new ChatSessions();
  sessions.save(hostSession());
  return sessions;
}

describe("ChatSessions", () => {
  it("keeps a session by chat id, and has nothing for an unknown chat", () => {
    const sessions = new ChatSessions();
    const session = hostSession();
    sessions.save(session);
    expect(sessions.get(CHAT_ID)).toBe(session);
    expect(sessions.get("other")).toBeUndefined();
  });

  it("records who the other person is in a new session object", () => {
    const sessions = storeWithChat();
    const before = sessions.get(CHAT_ID);
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    expect(sessions.get(CHAT_ID)?.peer).toEqual({ name: "Guest" });
    expect(sessions.get(CHAT_ID)).not.toBe(before);
  });

  it("adds messages in order", () => {
    const sessions = storeWithChat();
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.addMessage(CHAT_ID, { ...HELLO, id: "m2" });
    expect(sessions.get(CHAT_ID)?.messages.map((message) => message.id)).toEqual(["m1", "m2"]);
  });

  it("changes one message's status", () => {
    const sessions = storeWithChat();
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.addMessage(CHAT_ID, { ...HELLO, id: "m2" });
    sessions.setStatus(CHAT_ID, "m1", "sent");
    const statuses = sessions.get(CHAT_ID)?.messages.map((message) => message.status);
    expect(statuses).toEqual(["sent", "sending"]);
  });

  it("tells a chat's subscribers about every change, and only that chat's", () => {
    const sessions = storeWithChat();
    sessions.save(hostSession("other"));
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener);
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.setPeer("other", { name: "Guest" });
    expect(listener).toHaveBeenCalledOnce();
  });

  it("stops telling a subscriber once it unsubscribes", () => {
    const sessions = storeWithChat();
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener)();
    sessions.addMessage(CHAT_ID, HELLO);
    expect(listener).not.toHaveBeenCalled();
  });

  it("forgets a chat's keys and messages when it ends, and says so", () => {
    const sessions = storeWithChat();
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener);
    sessions.end(CHAT_ID, "expired");
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(listener).toHaveBeenCalledOnce();
  });

  it("remembers only why a chat ended", () => {
    const sessions = storeWithChat();
    expect(sessions.endReason(CHAT_ID)).toBeUndefined();
    sessions.end(CHAT_ID, "expired");
    expect(sessions.endReason(CHAT_ID)).toBe("expired");
  });
});
