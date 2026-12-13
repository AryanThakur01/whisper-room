import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, HostKeys, KeyMismatchError, PreKeyBundle } from "../../src";

/** Returns a host's bundle as JSON, the form it travels in. */
const hostBundleJson = () => {
  const host = HostKeys.generate();
  return { host, json: host.toBundle().toJSON() };
};

describe("PreKeyBundle", () => {
  it("verifies against the host's fingerprint", () => {
    const { host, json } = hostBundleJson();
    const bundle = PreKeyBundle.fromJSON(json);

    expect(() => bundle.verify(host.fingerprint)).not.toThrow();
  });

  it("survives a round trip through JSON", () => {
    const { json } = hostBundleJson();
    const wireText = JSON.stringify(json);

    expect(PreKeyBundle.fromJSON(JSON.parse(wireText)).toJSON()).toEqual(json);
  });

  it("rejects a fingerprint from another host", () => {
    const { json } = hostBundleJson();
    const otherHost = HostKeys.generate();
    const bundle = PreKeyBundle.fromJSON(json);

    expect(() => bundle.verify(otherHost.fingerprint)).toThrow(KeyMismatchError);
  });

  it("rejects a signed prekey swapped by the server", () => {
    const { host, json } = hostBundleJson();
    const swappedKey = Bytes.toBase64Url(Bytes.random(32));
    const signedPreKey = { ...json.signedPreKey, publicKey: swappedKey };
    const bundle = PreKeyBundle.fromJSON({ ...json, signedPreKey });

    expect(() => bundle.verify(host.fingerprint)).toThrow(KeyMismatchError);
  });

  it("rejects a whole bundle swapped by the server", () => {
    const { host } = hostBundleJson();
    const { json: impostorJson } = hostBundleJson();
    const bundle = PreKeyBundle.fromJSON(impostorJson);

    expect(() => bundle.verify(host.fingerprint)).toThrow(KeyMismatchError);
  });

  it("accepts a bundle whose one-time prekey was already used", () => {
    const { host, json } = hostBundleJson();
    const { oneTimePreKey: _used, ...withoutOneTimeKey } = json;
    const bundle = PreKeyBundle.fromJSON(withoutOneTimeKey);

    expect(bundle.oneTimePreKey).toBeNull();
    expect(() => bundle.verify(host.fingerprint)).not.toThrow();
    expect(bundle.toJSON()).toEqual(withoutOneTimeKey);
  });

  it("rejects keys of the wrong length or encoding", () => {
    const { json } = hostBundleJson();
    const shortKey = Bytes.toBase64Url(Bytes.random(31));

    expect(() => PreKeyBundle.fromJSON({ ...json, identityKey: shortKey })).toThrow(CryptoError);
    expect(() => PreKeyBundle.fromJSON({ ...json, identityKey: "%%%" })).toThrow(CryptoError);
  });
});
