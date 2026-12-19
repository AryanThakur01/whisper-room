// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { HostKeys, type SendRequest } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { GuestMessages } from "./guest-messages.test-helper";
import { ProfileReply } from "./profile-reply";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

/** A host tab whose guest's profile has arrived, with a relay that records what was sent. */
function hostWithGuest(
  send: (request: SendRequest) => Promise<unknown> = async () => ({ msgId: 1 }),
) {
  const hostKeys = HostKeys.generate();
  const guest = GuestMessages.for(hostKeys);
  const channel = ChatChannel.forHost(hostKeys);
  channel.receive(guest.next({ t: "profile", name: "Bob" }));
  const sessions = new ChatSessions();
  const session = { chatId: CHAT_ID, role: "host" as const, token: "t", expiresAt: 1, channel };
  sessions.save({ ...session, peer: { name: "Bob" }, messages: [], myName: "Alice" });
  const relay = { send: vi.fn(send) };
  return { relay, sessions, guest, reply: new ProfileReply(relay, sessions) };
}

describe("ProfileReply", () => {
  it("sends the host's name, readable only by the guest, and remembers it went", async () => {
    const { relay, sessions, guest, reply } = hostWithGuest();
    await reply.send(CHAT_ID);
    const sent = relay.send.mock.calls[0]![0];
    expect(guest.read(sent.envelope)).toEqual({ t: "profile", name: "Alice" });
    expect(sessions.get(CHAT_ID)?.profileSent).toBe(true);
  });

  it("sends it only once", async () => {
    const { relay, reply } = hostWithGuest();
    await reply.send(CHAT_ID);
    await reply.send(CHAT_ID);
    expect(relay.send).toHaveBeenCalledTimes(1);
  });

  it("tries again later when the relay couldn't be reached", async () => {
    const { relay, sessions, reply } = hostWithGuest(() => Promise.reject(new Error("offline")));
    await reply.send(CHAT_ID);
    expect(sessions.get(CHAT_ID)?.profileSent).toBeFalsy();
    relay.send.mockResolvedValue({ msgId: 2 });
    await reply.send(CHAT_ID);
    expect(sessions.get(CHAT_ID)?.profileSent).toBe(true);
  });

  it("sends nothing for a guest, or before the guest's profile has arrived", async () => {
    const { relay, sessions, reply } = hostWithGuest();
    sessions.save({ ...sessions.get(CHAT_ID)!, peer: null });
    await reply.send(CHAT_ID);
    sessions.save({ ...sessions.get(CHAT_ID)!, peer: { name: "Bob" }, role: "guest" });
    await reply.send(CHAT_ID);
    expect(relay.send).not.toHaveBeenCalled();
  });
});
