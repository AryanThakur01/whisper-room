import { describe, expect, it } from "vitest";
import { CryptoError, Fingerprint, HostKeys, X3dhInitiator, X3dhResponder } from "../../src";

describe("HostKeys", () => {
  it("creates fresh keys for every chat", () => {
    const first = HostKeys.generate();
    const second = HostKeys.generate();

    expect(first.fingerprint).not.toBe(second.fingerprint);
  });

  it("fingerprints its identity key", () => {
    const host = HostKeys.generate();

    expect(host.fingerprint).toBe(Fingerprint.of(host.identity.publicKey));
  });

  it("publishes only the public halves of its keys in the bundle", () => {
    const host = HostKeys.generate();
    const bundle = host.toBundle();

    expect(bundle.identityKey).toEqual(host.identity.publicKey);
    expect(bundle.signedPreKey.publicKey).toEqual(host.signedPreKey.keyPair.publicKey);
    expect(bundle.oneTimePreKey?.publicKey).toEqual(host.oneTimePreKey?.keyPair.publicKey);
  });

  it("numbers its first prekeys 1", () => {
    const bundle = HostKeys.generate().toBundle();

    expect(bundle.signedPreKey.id).toBe(1);
    expect(bundle.oneTimePreKey?.id).toBe(1);
  });

  it("finds its one-time prekey by id", () => {
    const host = HostKeys.generate();

    expect(host.findOneTimePreKey(1)).toBe(host.oneTimePreKey);
    expect(host.findOneTimePreKey(2)).toBeNull();
  });

  it("leaves the one-time prekey out of the bundle once deleted", () => {
    const host = HostKeys.generate();
    host.deleteOneTimePreKey();

    expect(host.oneTimePreKey).toBeNull();
    expect(host.findOneTimePreKey(1)).toBeNull();
    expect(host.toBundle().oneTimePreKey).toBeNull();
  });
});

describe("HostKeys export and restore", () => {
  const roundTrip = (host: HostKeys) => HostKeys.restore(JSON.parse(JSON.stringify(host.export())));

  it("restores the same identity, fingerprint and public bundle", () => {
    const host = HostKeys.generate();
    const restored = roundTrip(host);
    expect(restored.fingerprint).toBe(host.fingerprint);
    expect(restored.toBundle().toJSON()).toEqual(host.toBundle().toJSON());
  });

  it("restores keys that still complete a guest's handshake", () => {
    const host = HostKeys.generate();
    const guest = X3dhInitiator.start(host.toBundle(), host.fingerprint);
    const restored = roundTrip(host);
    const accepted = X3dhResponder.accept(restored, guest.header);
    expect(accepted.sharedKey).toEqual(guest.sharedKey);
  });

  it("remembers that the one-time prekey was used", () => {
    const host = HostKeys.generate();
    host.deleteOneTimePreKey();
    expect(roundTrip(host).oneTimePreKey).toBeNull();
  });

  it("refuses a record with a key of the wrong length", () => {
    const secrets = HostKeys.generate().export();
    const broken = { ...secrets, identityPrivateKey: "abc" };
    expect(() => HostKeys.restore(broken)).toThrow(CryptoError);
  });
});
