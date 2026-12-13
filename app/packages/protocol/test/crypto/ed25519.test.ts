import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, Ed25519, Ed25519KeyPair, X25519KeyPair } from "../../src";

const message = Bytes.fromUtf8("signed prekey");

describe("Ed25519KeyPair", () => {
  it("signs messages that verify with its public key", () => {
    const identity = Ed25519KeyPair.generate();
    const signature = identity.sign(message);

    expect(signature).toHaveLength(64);
    expect(Ed25519.verify(identity.publicKey, message, signature)).toBe(true);
  });

  it("fails verification for a changed message or another key", () => {
    const identity = Ed25519KeyPair.generate();
    const stranger = Ed25519KeyPair.generate();
    const signature = identity.sign(message);
    const changed = Bytes.fromUtf8("signed prekeY");

    expect(Ed25519.verify(identity.publicKey, changed, signature)).toBe(false);
    expect(Ed25519.verify(stranger.publicKey, message, signature)).toBe(false);
  });

  it("returns false for a malformed signature instead of throwing", () => {
    const identity = Ed25519KeyPair.generate();

    expect(Ed25519.verify(identity.publicKey, message, new Uint8Array(10))).toBe(false);
  });

  it("converts to an X25519 key pair usable for Diffie-Hellman", () => {
    const identity = Ed25519KeyPair.generate();
    const peer = X25519KeyPair.generate();
    const converted = identity.toX25519();
    const peerView = Ed25519.publicKeyToX25519(identity.publicKey);

    expect(converted.publicKey).toEqual(peerView);
    expect(converted.agree(peer.publicKey)).toEqual(peer.agree(peerView));
  });

  it("rejects a public key of the wrong length when converting", () => {
    expect(() => Ed25519.publicKeyToX25519(new Uint8Array(31))).toThrow(CryptoError);
  });
});
