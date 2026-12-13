import { describe, expect, it } from "vitest";
import {
  Bytes,
  HostKeys,
  KeyMismatchError,
  PreKeyBundle,
  X3dhError,
  X3dhHeader,
  X3dhInitiator,
  X3dhResponder,
} from "../../src";

/** A host's bundle as a guest receives it: through JSON, from the server. */
const fetchBundle = (host: HostKeys) => PreKeyBundle.fromJSON(host.toBundle().toJSON());

/** Sends a header across the wire and back, as the relay would. */
const overTheWire = (header: X3dhHeader) => X3dhHeader.fromJSON(header.toJSON());

describe("X3DH handshake", () => {
  it("gives guest and host the same shared key and associated data", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const hostSide = X3dhResponder.accept(host, overTheWire(guest.header));

    expect(hostSide.sharedKey).toEqual(guest.sharedKey);
    expect(hostSide.associatedData).toEqual(guest.associatedData);
    expect(guest.sharedKey).toHaveLength(32);
  });

  it("works when the one-time prekey is no longer available", () => {
    const host = HostKeys.generate();
    host.deleteOneTimePreKey();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const hostSide = X3dhResponder.accept(host, guest.header);

    expect(guest.header.oneTimePreKeyId).toBeNull();
    expect(hostSide.sharedKey).toEqual(guest.sharedKey);
  });

  it("hands each side its first ratchet key: the host's signed prekey", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const hostSide = X3dhResponder.accept(host, guest.header);

    expect(guest.peerRatchetKey).toEqual(host.signedPreKey.keyPair.publicKey);
    expect(hostSide.ratchetKeyPair).toBe(host.signedPreKey.keyPair);
  });

  it("tells the host who the guest is", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const hostSide = X3dhResponder.accept(host, guest.header);

    expect(hostSide.peerIdentityKey).toEqual(guest.identity.publicKey);
  });

  it("creates different keys for every chat", () => {
    const host = HostKeys.generate();
    const first = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const second = X3dhInitiator.start(fetchBundle(host), host.fingerprint);

    expect(Bytes.equal(first.sharedKey, second.sharedKey)).toBe(false);
  });

  it("stops before any key agreement when the bundle is not the link's host", () => {
    const host = HostKeys.generate();
    const impostor = HostKeys.generate();

    expect(() => X3dhInitiator.start(fetchBundle(impostor), host.fingerprint)).toThrow(
      KeyMismatchError,
    );
  });

  it("deletes the one-time prekey after use, so a replayed header fails", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    X3dhResponder.accept(host, guest.header);

    expect(host.oneTimePreKey).toBeNull();
    expect(() => X3dhResponder.accept(host, guest.header)).toThrow(X3dhError);
  });

  it("rejects a header naming a signed prekey the host does not have", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const wrongId = { ...guest.header.toJSON(), signedPreKeyId: 99 };

    expect(() => X3dhResponder.accept(host, X3dhHeader.fromJSON(wrongId))).toThrow(X3dhError);
  });

  it("gives a different key if the server swaps the guest's identity", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(fetchBundle(host), host.fingerprint);
    const impostorIdentity = HostKeys.generate().identity.publicKey;
    const swapped = { ...guest.header.toJSON(), identityKey: Bytes.toBase64Url(impostorIdentity) };
    const hostSide = X3dhResponder.accept(host, X3dhHeader.fromJSON(swapped));

    expect(Bytes.equal(hostSide.sharedKey, guest.sharedKey)).toBe(false);
  });
});
