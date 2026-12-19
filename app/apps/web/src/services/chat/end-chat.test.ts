// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { HostKeys, type LeaveRequest } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { EndChat } from "./end-chat";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

function setUp(leave: (request: LeaveRequest) => Promise<unknown> = async () => ({})) {
  const sessions = new ChatSessions();
  const channel = ChatChannel.forHost(HostKeys.generate());
  const session = { chatId: CHAT_ID, role: "host" as const, token: "my-token", expiresAt: 1 };
  sessions.save({ ...session, peer: null, messages: [], channel });
  const relay = { leave: vi.fn(leave) };
  return { relay, sessions, endChat: new EndChat(relay, sessions) };
}

describe("EndChat", () => {
  it("asks the relay to end the chat with this seat's token, then wipes it here", async () => {
    const { relay, sessions, endChat } = setUp();
    await endChat.run(CHAT_ID);
    expect(relay.leave).toHaveBeenCalledWith({ chatId: CHAT_ID, token: "my-token" });
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(sessions.endReason(CHAT_ID)).toBe("left");
  });

  it("keeps the chat when the relay can't be reached, so it never ends on one side only", async () => {
    const { sessions, endChat } = setUp(() => Promise.reject(new Error("offline")));
    await expect(endChat.run(CHAT_ID)).rejects.toThrow("offline");
    expect(sessions.get(CHAT_ID)).toBeDefined();
  });

  it("does nothing for a chat this browser doesn't hold", async () => {
    const { relay, endChat } = setUp();
    await endChat.run("unknown");
    expect(relay.leave).not.toHaveBeenCalled();
  });
});
