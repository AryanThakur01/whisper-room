import { describe, expect, it } from "vitest";
import { Fingerprint, HostKeys } from "../../src";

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
    expect(bundle.oneTimePreKey?.publicKey).toEqual(host.oneTimePreKey.keyPair.publicKey);
  });

  it("numbers its first prekeys 1", () => {
    const bundle = HostKeys.generate().toBundle();

    expect(bundle.signedPreKey.id).toBe(1);
    expect(bundle.oneTimePreKey?.id).toBe(1);
  });
});
