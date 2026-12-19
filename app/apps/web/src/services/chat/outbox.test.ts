// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  DoubleRatchet,
  HostKeys,
  PreKeyBundle,
  X3dhInitiator,
  type SendRequest,
  type SendResult,
} from "@whisper-room/protocol";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { Outbox } from "./outbox";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const NOW = 1_765_800_000_000;

/** This tab is the guest; `host` is the other tab's channel, to check what was actually sent. */
function guestTab(send: (request: SendRequest) => Promise<SendResult>) {
  const hostKeys = HostKeys.generate();
  const bundle = PreKeyBundle.fromJSON(hostKeys.toBundle().toJSON());
  const handshake = X3dhInitiator.start(bundle, hostKeys.fingerprint);
  const channel = ChatChannel.forGuest(DoubleRatchet.initiator(handshake));
  const host = ChatChannel.forHost(hostKeys);
  host.receive({ ...channel.send({ t: "profile", name: "" }), x3dh: handshake.header.toJSON() });

  const sessions = new ChatSessions();
  const session = { role: "guest" as const, chatId: CHAT_ID, token: "t", expiresAt: 1, channel };
  sessions.save({ ...session, peer: null, messages: [] });
  const relay = { send: vi.fn(send) };
  const waits: number[] = [];
  const wait = async (ms: number) => void waits.push(ms);
  const outbox = new Outbox(
    relay,
    sessions,
    () => NOW,
    () => "m1",
    wait,
  );
  const messages = () => sessions.get(CHAT_ID)?.messages ?? [];
  return { outbox, relay, host, sessions, messages, waits };
}

describe("Outbox", () => {
  it("shows the message as sending, then sent once the relay accepts it", async () => {
    let accept: (result: SendResult) => void = () => {};
    const { outbox, messages } = guestTab(() => new Promise((resolve) => (accept = resolve)));
    const sending = outbox.send(CHAT_ID, "hi");
    expect(messages()).toEqual([{ id: "m1", body: "hi", ts: NOW, from: "me", status: "sending" }]);
    accept({ msgId: 7 });
    await sending;
    expect(messages()[0]?.status).toBe("sent");
  });

  it("sends a text only the other person can read", async () => {
    const { outbox, relay, host } = guestTab(async () => ({ msgId: 7 }));
    await outbox.send(CHAT_ID, "hi");
    const [request] = relay.send.mock.calls[0]!;
    expect(request.chatId).toBe(CHAT_ID);
    expect(host.receive(request.envelope)).toEqual({ t: "text", id: "m1", body: "hi", ts: NOW });
  });

  it("marks the message failed when the relay refuses it", async () => {
    const { outbox, messages } = guestTab(() => Promise.reject(new Error("offline")));
    await outbox.send(CHAT_ID, "hi");
    expect(messages()[0]?.status).toBe("failed");
  });

  it("marks the message not sent when too many wait for the other person", async () => {
    const full = new RelayRequestError({ code: "QUEUE_FULL", message: "full" });
    const { outbox, messages, sessions } = guestTab(() => Promise.reject(full));
    await outbox.send(CHAT_ID, "hi");
    expect(messages()[0]?.status).toBe("failed");
    expect(sessions.get(CHAT_ID)).toBeDefined();
  });

  it("ends the chat when the relay says it is gone", async () => {
    const gone = new RelayRequestError({ code: "CHAT_NOT_FOUND", message: "gone" });
    const { outbox, sessions } = guestTab(() => Promise.reject(gone));
    await outbox.send(CHAT_ID, "hi");
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(sessions.endReason(CHAT_ID)).toBe("expired");
  });

  it("retries quietly when rate limited, with the same envelope, then shows it sent", async () => {
    const limited = new RelayRequestError({ code: "RATE_LIMITED", message: "slow down" });
    const { outbox, relay, messages, waits } = guestTab(() => Promise.reject(limited));
    relay.send.mockRejectedValueOnce(limited).mockResolvedValueOnce({ msgId: 7 });
    await outbox.send(CHAT_ID, "hi");
    expect(messages()[0]?.status).toBe("sent");
    expect(waits).toEqual([500]);
    const [first, second] = relay.send.mock.calls.map(([request]) => request.envelope);
    expect(second).toEqual(first);
  });

  it("gives up after a few tries and marks the message not sent", async () => {
    const limited = new RelayRequestError({ code: "RATE_LIMITED", message: "slow down" });
    const { outbox, relay, messages, waits } = guestTab(() => Promise.reject(limited));
    await outbox.send(CHAT_ID, "hi");
    expect(messages()[0]?.status).toBe("failed");
    expect(waits).toEqual([500, 1000, 2000]);
    expect(relay.send).toHaveBeenCalledTimes(4);
  });

  it("does nothing for a chat this tab doesn't hold", async () => {
    const { outbox, relay } = guestTab(async () => ({ msgId: 7 }));
    await outbox.send("another-chat", "hi");
    expect(relay.send).not.toHaveBeenCalled();
  });
});
