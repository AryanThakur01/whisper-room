import { describe, expect, it } from "vitest";
import { DoubleRatchet, HostKeys, SafetyCode, X3dhInitiator, X3dhResponder } from "../../src";

/** A real handshake, keeping both identity keys so the expected code can be checked. */
function handshake() {
  const host = HostKeys.generate();
  const guestStart = X3dhInitiator.start(host.toBundle(), host.fingerprint);
  const guest = DoubleRatchet.initiator(guestStart);
  const hostRatchet = DoubleRatchet.responder(X3dhResponder.accept(host, guestStart.header));
  const expected = SafetyCode.of(host.identity.publicKey, guestStart.identity.publicKey);
  return { guest, host: hostRatchet, expected };
}

describe("DoubleRatchet.safetyCode", () => {
  it("gives both sides the code made from both identity keys", () => {
    const { guest, host, expected } = handshake();
    expect(guest.safetyCode().toString()).toBe(expected.toString());
    expect(host.safetyCode().toString()).toBe(expected.toString());
  });

  it("still gives the same code after the session is saved and restored", () => {
    const { guest, expected } = handshake();
    const restored = DoubleRatchet.restore(JSON.parse(JSON.stringify(guest.export())));
    expect(restored.safetyCode().toString()).toBe(expected.toString());
  });

  it("differs between two separate chats", () => {
    expect(handshake().guest.safetyCode().toString()).not.toBe(
      handshake().guest.safetyCode().toString(),
    );
  });
});
