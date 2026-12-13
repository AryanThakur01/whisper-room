import { describe, expect, it } from "vitest";
import { Bytes, Ed25519, Ed25519KeyPair, SignedPreKey } from "../../src";

describe("SignedPreKey", () => {
  it("is signed by the identity key over the context label and its public key", () => {
    const identity = Ed25519KeyPair.generate();
    const preKey = SignedPreKey.create(1, identity);
    const context = Bytes.fromUtf8("WR_SPK_v1");
    const signedMessage = Bytes.concat(context, preKey.keyPair.publicKey);

    expect(Ed25519.verify(identity.publicKey, signedMessage, preKey.signature)).toBe(true);
  });

  it("verifies its public part against the signing identity only", () => {
    const identity = Ed25519KeyPair.generate();
    const stranger = Ed25519KeyPair.generate();
    const publicPart = SignedPreKey.create(1, identity).toPublic();

    expect(SignedPreKey.isValid(identity.publicKey, publicPart)).toBe(true);
    expect(SignedPreKey.isValid(stranger.publicKey, publicPart)).toBe(false);
  });

  it("keeps its id", () => {
    const identity = Ed25519KeyPair.generate();

    expect(SignedPreKey.create(7, identity).toPublic().id).toBe(7);
  });
});
