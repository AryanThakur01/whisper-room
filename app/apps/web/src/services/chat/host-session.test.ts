// @vitest-environment node
import { describe, expect, it } from "vitest";
import { HostKeys } from "@whisper-room/protocol";
import { GuestMessages } from "./guest-messages.test-helper";
import { HostSession } from "./host-session";

const PROFILE = { t: "profile", name: "" } as const;

describe("HostSession", () => {
  it("finishes the handshake from the guest's first envelope and decrypts it", () => {
    const hostKeys = HostKeys.generate();
    const guest = new GuestMessages(hostKeys);
    expect(new HostSession(hostKeys).receive(guest.next(PROFILE))).toEqual(PROFILE);
  });

  it("keeps decrypting with the same session afterwards", () => {
    const hostKeys = HostKeys.generate();
    const guest = new GuestMessages(hostKeys);
    const session = new HostSession(hostKeys);
    session.receive(guest.next(PROFILE));
    const renamed = { t: "profile", name: "Bob" } as const;
    expect(session.receive(guest.next(renamed))).toEqual(renamed);
  });

  it("refuses a first envelope without the handshake", () => {
    const hostKeys = HostKeys.generate();
    const guest = new GuestMessages(hostKeys);
    guest.next(PROFILE);
    expect(() => new HostSession(hostKeys).receive(guest.next(PROFILE))).toThrow();
  });
});
