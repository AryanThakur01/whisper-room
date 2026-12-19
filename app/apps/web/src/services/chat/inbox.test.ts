// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  DoubleRatchet,
  HostKeys,
  PreKeyBundle,
  X3dhInitiator,
  type Delivery,
} from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { GuestMessages } from "./guest-messages.test-helper";
import { Inbox } from "./inbox";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const PROFILE = { t: "profile", name: "" } as const;
const HI = { t: "text", id: "m1", body: "hi", ts: 5 } as const;
const DROPPED = "A message couldn't be read and was dropped.";

/** The same envelope with its ciphertext changed, as an attacker in between would. */
const tampered = (envelope: Delivery["envelope"]) => ({
  ...envelope,
  ciphertext: envelope.ciphertext.replace(/^./, (c) => (c === "A" ? "B" : "A")),
});

/** Stands in for the relay connection: the test pushes deliveries by hand. */
class FakeDeliveries {
  private listener: ((delivery: Delivery) => void) | null = null;

  onDeliver(listener: (delivery: Delivery) => void): () => void {
    this.listener = listener;
    return () => (this.listener = null);
  }

  private nextMsgId = 1;

  /** Each push is a new relay message unless `msgId` repeats one, as a redelivery does. */
  push(envelope: Delivery["envelope"], chatId = CHAT_ID, msgId = this.nextMsgId++): void {
    this.listener?.({ chatId, msgId, envelope });
  }
}

/** This tab is the host of CHAT_ID; `guest` plays the other tab. */
function hostTab() {
  const hostKeys = HostKeys.generate();
  const sessions = new ChatSessions();
  const channel = ChatChannel.forHost(hostKeys);
  const session = { role: "host" as const, chatId: CHAT_ID, token: "t", expiresAt: 1, channel };
  sessions.save({ ...session, peer: null, messages: [] });
  const relay = new FakeDeliveries();
  const onPeerProfile = vi.fn();
  const clock = { time: 1_000_000, now: () => clock.time };
  const stop = new Inbox(relay, sessions, onPeerProfile, () => clock.now()).start();
  return { relay, sessions, stop, onPeerProfile, clock, guest: GuestMessages.for(hostKeys) };
}

describe("Inbox", () => {
  it("records the guest once their profile decrypts; a blank name stays blank", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE));
    expect(sessions.get(CHAT_ID)?.peer).toEqual({ name: "" });
  });

  it("cleans the name the other person sent before keeping it", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next({ t: "profile", name: "Mallory\u202E\n" + "x".repeat(50) }));
    const name = sessions.get(CHAT_ID)?.peer?.name ?? "";
    expect(name.startsWith("Mallory x")).toBe(true);
    expect(name).toHaveLength(32);
  });

  it("asks for the host's own profile to go back once the guest's arrives", () => {
    const { relay, onPeerProfile, guest } = hostTab();
    relay.push(guest.next(PROFILE));
    expect(onPeerProfile).toHaveBeenCalledWith(CHAT_ID);
  });

  it("adds the other person's text as a received message", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE));
    relay.push(guest.next(HI));
    const expected = { id: "m1", body: "hi", ts: 5, from: "them", status: "received" };
    expect(sessions.get(CHAT_ID)?.messages).toEqual([expected]);
  });

  it("ignores deliveries for chats this tab doesn't hold", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE), "another-chat");
    expect(sessions.get(CHAT_ID)?.peer).toBeNull();
  });

  it("drops a message that can't be decrypted, and says so", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE));
    expect(() => relay.push(tampered(guest.next(HI)))).not.toThrow();
    const messages = sessions.get(CHAT_ID)!.messages;
    expect(messages).toMatchObject([{ from: "system", body: DROPPED }]);
  });

  it("says so at most once every few seconds, so it can't be spammed", () => {
    const { relay, sessions, guest, clock } = hostTab();
    relay.push(guest.next(PROFILE));
    relay.push(tampered(guest.next(HI)));
    relay.push(tampered(guest.next(HI)));
    expect(sessions.get(CHAT_ID)!.messages).toHaveLength(1);
    clock.time += 5_000;
    relay.push(tampered(guest.next(HI)));
    expect(sessions.get(CHAT_ID)!.messages).toHaveLength(2);
  });

  it("ignores a message delivered again after a lost confirmation, quietly", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE), CHAT_ID, 10);
    const hi = guest.next(HI);
    relay.push(hi, CHAT_ID, 11);
    relay.push(hi, CHAT_ID, 11);
    expect(sessions.get(CHAT_ID)!.messages).toMatchObject([{ body: "hi", from: "them" }]);
  });

  it("stops when told to", () => {
    const { relay, sessions, stop, guest } = hostTab();
    stop();
    relay.push(guest.next(PROFILE));
    expect(sessions.get(CHAT_ID)?.peer).toBeNull();
  });

  it("works for the guest's tab too", () => {
    const hostKeys = HostKeys.generate();
    const bundle = PreKeyBundle.fromJSON(hostKeys.toBundle().toJSON());
    const handshake = X3dhInitiator.start(bundle, hostKeys.fingerprint);
    const guestChannel = ChatChannel.forGuest(DoubleRatchet.initiator(handshake));
    const hostChannel = ChatChannel.forHost(hostKeys);
    hostChannel.receive({ ...guestChannel.send(PROFILE), x3dh: handshake.header.toJSON() });

    const sessions = new ChatSessions();
    const session = { role: "guest" as const, chatId: CHAT_ID, token: "t", expiresAt: 1 };
    sessions.save({ ...session, peer: null, messages: [], channel: guestChannel });
    const relay = new FakeDeliveries();
    new Inbox(relay, sessions).start();
    relay.push(hostChannel.send(HI));
    expect(sessions.get(CHAT_ID)?.messages).toMatchObject([{ body: "hi", from: "them" }]);
  });
});
