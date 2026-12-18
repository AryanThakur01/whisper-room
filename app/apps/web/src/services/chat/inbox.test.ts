// @vitest-environment node
import { describe, expect, it } from "vitest";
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

/** Stands in for the relay connection: the test pushes deliveries by hand. */
class FakeDeliveries {
  private listener: ((delivery: Delivery) => void) | null = null;

  onDeliver(listener: (delivery: Delivery) => void): () => void {
    this.listener = listener;
    return () => (this.listener = null);
  }

  push(envelope: Delivery["envelope"], chatId = CHAT_ID): void {
    this.listener?.({ chatId, msgId: 1, envelope });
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
  const stop = new Inbox(relay, sessions).start();
  return { relay, sessions, stop, guest: GuestMessages.for(hostKeys) };
}

describe("Inbox", () => {
  it("records the guest once their profile decrypts, named Guest until names exist", () => {
    const { relay, sessions, guest } = hostTab();
    relay.push(guest.next(PROFILE));
    expect(sessions.get(CHAT_ID)?.peer).toEqual({ name: "Guest" });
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

  it("drops a message that can't be decrypted", () => {
    const { relay, sessions, guest } = hostTab();
    const envelope = guest.next(PROFILE);
    const tampered = { ...envelope, ciphertext: envelope.ciphertext.replace(/^./, "A") };
    expect(() => relay.push(tampered)).not.toThrow();
    expect(sessions.get(CHAT_ID)?.peer).toBeNull();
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
