import { describe, expect, it } from "vitest";
import { Bytes, Ed25519KeyPair, Fingerprint, Hash } from "../../src";

describe("Fingerprint", () => {
  it("is the first 16 bytes of SHA-256 of the identity key, in base64url", () => {
    const identity = Ed25519KeyPair.generate();
    const digest = Hash.sha256(identity.publicKey);
    const expected = Bytes.toBase64Url(digest.subarray(0, 16));

    expect(Fingerprint.of(identity.publicKey)).toBe(expected);
  });

  it("is 22 URL-safe characters", () => {
    const identity = Ed25519KeyPair.generate();

    expect(Fingerprint.of(identity.publicKey)).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it("differs between identity keys", () => {
    const first = Ed25519KeyPair.generate();
    const second = Ed25519KeyPair.generate();

    expect(Fingerprint.of(first.publicKey)).not.toBe(Fingerprint.of(second.publicKey));
  });

  it("matches only the key it was made from", () => {
    const identity = Ed25519KeyPair.generate();
    const stranger = Ed25519KeyPair.generate();
    const fingerprint = Fingerprint.of(identity.publicKey);

    expect(Fingerprint.matches(identity.publicKey, fingerprint)).toBe(true);
    expect(Fingerprint.matches(stranger.publicKey, fingerprint)).toBe(false);
  });

  it("does not match a malformed fingerprint", () => {
    const identity = Ed25519KeyPair.generate();

    expect(Fingerprint.matches(identity.publicKey, "not a fingerprint!")).toBe(false);
    expect(Fingerprint.matches(identity.publicKey, "")).toBe(false);
  });
});
