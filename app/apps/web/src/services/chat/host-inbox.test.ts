// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { HostKeys, type Delivery } from "@whisper-room/protocol";
import { GuestMessages } from "./guest-messages.test-helper";
import { HostInbox } from "./host-inbox";
import type { HostedChat } from "./start-chat";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

/** Stands in for the relay connection: the test pushes deliveries by hand. */
class FakeDeliveries {
  private listener: ((delivery: Delivery) => void) | null = null;

  onDeliver(listener: (delivery: Delivery) => void): () => void {
    this.listener = listener;
    return () => (this.listener = null);
  }

  push(delivery: Delivery): void {
    this.listener?.(delivery);
  }
}

function setUp() {
  const hostKeys = HostKeys.generate();
  const chat = { chatId: CHAT_ID, hostKeys } as HostedChat;
  const relay = new FakeDeliveries();
  const onGuest = vi.fn();
  const stop = new HostInbox(relay).watch(chat, onGuest);
  const guest = new GuestMessages(hostKeys);
  return { relay, onGuest, stop, guest };
}

describe("HostInbox", () => {
  it("reports the guest once their first message decrypts, named Guest until names exist", () => {
    const { relay, onGuest, guest } = setUp();
    relay.push({ chatId: CHAT_ID, msgId: 1, envelope: guest.next({ t: "profile", name: "" }) });
    expect(onGuest).toHaveBeenCalledWith({ name: "Guest" });
  });

  it("ignores deliveries for other chats", () => {
    const { relay, onGuest, guest } = setUp();
    relay.push({ chatId: "another", msgId: 1, envelope: guest.next({ t: "profile", name: "" }) });
    expect(onGuest).not.toHaveBeenCalled();
  });

  it("drops a message that can't be decrypted without failing", () => {
    const { relay, onGuest, guest } = setUp();
    const envelope = guest.next({ t: "profile", name: "" });
    const tampered = { ...envelope, ciphertext: envelope.ciphertext.replace(/^./, "A") };
    expect(() => relay.push({ chatId: CHAT_ID, msgId: 1, envelope: tampered })).not.toThrow();
    expect(onGuest).not.toHaveBeenCalled();
  });

  it("stops watching when told to", () => {
    const { relay, onGuest, stop, guest } = setUp();
    stop();
    relay.push({ chatId: CHAT_ID, msgId: 1, envelope: guest.next({ t: "profile", name: "" }) });
    expect(onGuest).not.toHaveBeenCalled();
  });
});
