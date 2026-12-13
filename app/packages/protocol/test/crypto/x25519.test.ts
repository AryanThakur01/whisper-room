import { describe, expect, it } from "vitest";
import { Bytes, CryptoError, X25519KeyPair } from "../../src";

describe("X25519KeyPair", () => {
  it("matches the RFC 7748 Diffie-Hellman vector", () => {
    const alice = X25519KeyPair.fromPrivateKey(
      Bytes.fromHex("77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a"),
    );
    const bob = X25519KeyPair.fromPrivateKey(
      Bytes.fromHex("5dab087e624a8a4b79e17f8b83800ee66f3bb1292618b6fd1c2f8b27ff88e0eb"),
    );
    const shared = "4a5d9d5ba4ce2de1728e3bf480350f25e07e21c947d19e3376f09b3c1e161742";

    expect(Bytes.toHex(alice.publicKey)).toBe(
      "8520f0098930a754748b7ddcb43ef75a0dbf3a0d26381af4eba4a98eaa9b4e6a",
    );
    expect(Bytes.toHex(alice.agree(bob.publicKey))).toBe(shared);
    expect(Bytes.toHex(bob.agree(alice.publicKey))).toBe(shared);
  });

  it("derives the same secret on both sides for generated keys", () => {
    const alice = X25519KeyPair.generate();
    const bob = X25519KeyPair.generate();

    expect(alice.agree(bob.publicKey)).toEqual(bob.agree(alice.publicKey));
  });

  it("rejects a public key of the wrong length", () => {
    const alice = X25519KeyPair.generate();

    expect(() => alice.agree(new Uint8Array(31))).toThrow(CryptoError);
  });

  it("rejects a low-order public key that would give an all-zero secret", () => {
    const alice = X25519KeyPair.generate();

    expect(() => alice.agree(new Uint8Array(32))).toThrow(CryptoError);
  });
});
