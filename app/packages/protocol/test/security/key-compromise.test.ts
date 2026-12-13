import { describe, expect, it } from "vitest";
import {
  Bytes,
  CryptoError,
  DoubleRatchet,
  Ed25519,
  HostKeys,
  KeyAgreement,
  type X3dhHeader,
  X3dhError,
  X3dhInitiator,
  X3dhResponder,
} from "../../src";

const text = (value: string) => Bytes.fromUtf8(value);

/** A guest joins the host's chat and sends a first message; returns what crossed the wire. */
const joinChat = (host: HostKeys) => {
  const handshake = X3dhInitiator.start(host.toBundle(), host.fingerprint);
  const guest = DoubleRatchet.initiator(handshake);
  const firstMessage = guest.encrypt(text("first"));

  return { header: handshake.header, firstMessage };
};

/** An attacker with the host's long-term keys runs DH1 to DH3 by hand; DH4 needs the deleted prekey. */
const attackWithoutOneTimeKey = (host: HostKeys, header: X3dhHeader) => {
  const signedPreKey = host.signedPreKey.keyPair;
  const guestIdentity = Ed25519.publicKeyToX25519(header.identityKey);
  const dhOutputs = [
    signedPreKey.agree(guestIdentity),
    host.identity.toX25519().agree(header.ephemeralKey),
    signedPreKey.agree(header.ephemeralKey),
  ];
  const sharedKey = KeyAgreement.sharedKey(dhOutputs);
  const associatedData = KeyAgreement.associatedData(header.identityKey, host.identity.publicKey);

  return DoubleRatchet.responder({
    sharedKey,
    associatedData,
    peerIdentityKey: header.identityKey,
    ratchetKeyPair: signedPreKey,
  });
};

describe("Stolen host keys", () => {
  it("do not reveal a chat whose one-time prekey was used and deleted", () => {
    const host = HostKeys.generate();
    const recorded = joinChat(host);
    X3dhResponder.accept(host, recorded.header);

    const attacker = attackWithoutOneTimeKey(host, recorded.header);

    expect(() => X3dhResponder.accept(host, recorded.header)).toThrow(X3dhError);
    expect(() => attacker.decrypt(recorded.firstMessage)).toThrow(CryptoError);
  });

  it("do reveal the first messages when no one-time prekey was used, which is why every chat has one", () => {
    const host = HostKeys.generate();
    host.deleteOneTimePreKey();
    const recorded = joinChat(host);

    const attacker = DoubleRatchet.responder(X3dhResponder.accept(host, recorded.header));

    expect(attacker.decrypt(recorded.firstMessage)).toEqual(text("first"));
  });

  it("from one chat do not open another chat", () => {
    const stolenChat = HostKeys.generate();
    const otherChat = HostKeys.generate();
    const recorded = joinChat(otherChat);

    const attacker = DoubleRatchet.responder(X3dhResponder.accept(stolenChat, recorded.header));

    expect(() => attacker.decrypt(recorded.firstMessage)).toThrow(CryptoError);
  });
});
