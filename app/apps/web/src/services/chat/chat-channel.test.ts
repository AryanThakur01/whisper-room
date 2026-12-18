// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DoubleRatchet, HostKeys, PreKeyBundle, X3dhInitiator } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import { GuestMessages } from "./guest-messages.test-helper";

const PROFILE = { t: "profile", name: "" } as const;
const text = (body: string) => ({ t: "text", id: body, body, ts: 1 }) as const;

describe("ChatChannel for the host", () => {
  it("finishes the handshake from the guest's first envelope and decrypts it", () => {
    const hostKeys = HostKeys.generate();
    const guest = GuestMessages.for(hostKeys);
    expect(ChatChannel.forHost(hostKeys).receive(guest.next(PROFILE))).toEqual(PROFILE);
  });

  it("keeps decrypting with the same session afterwards", () => {
    const hostKeys = HostKeys.generate();
    const guest = GuestMessages.for(hostKeys);
    const channel = ChatChannel.forHost(hostKeys);
    channel.receive(guest.next(PROFILE));
    expect(channel.receive(guest.next(text("hi")))).toEqual(text("hi"));
  });

  it("refuses a first envelope without the handshake", () => {
    const hostKeys = HostKeys.generate();
    const guest = GuestMessages.for(hostKeys);
    guest.next(PROFILE);
    expect(() => ChatChannel.forHost(hostKeys).receive(guest.next(PROFILE))).toThrow();
  });

  it("can't send before the guest's first message arrives", () => {
    expect(() => ChatChannel.forHost(HostKeys.generate()).send(text("hello"))).toThrow();
  });

  it("sends replies the guest can read", () => {
    const hostKeys = HostKeys.generate();
    const guest = GuestMessages.for(hostKeys);
    const channel = ChatChannel.forHost(hostKeys);
    channel.receive(guest.next(PROFILE));
    const reply = channel.send(text("hello Bob"));
    expect(reply.x3dh).toBeUndefined();
    expect(guest.read(reply)).toEqual(text("hello Bob"));
  });
});

describe("ChatChannel for the guest", () => {
  it("sends messages the host can read, and reads the host's replies", () => {
    const hostKeys = HostKeys.generate();
    const bundle = PreKeyBundle.fromJSON(hostKeys.toBundle().toJSON());
    const handshake = X3dhInitiator.start(bundle, hostKeys.fingerprint);
    const guest = ChatChannel.forGuest(DoubleRatchet.initiator(handshake));
    const host = ChatChannel.forHost(hostKeys);

    const first = guest.send(PROFILE);
    host.receive({ ...first, x3dh: handshake.header.toJSON() });
    expect(host.receive(guest.send(text("hi")))).toEqual(text("hi"));
    expect(guest.receive(host.send(text("hello")))).toEqual(text("hello"));
  });
});
