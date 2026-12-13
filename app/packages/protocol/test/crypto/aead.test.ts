import { describe, expect, it } from "vitest";
import { Aead, Bytes, CryptoError, DecryptionError } from "../../src";

const key = Bytes.random(Aead.KEY_LENGTH);
const plaintext = Bytes.fromUtf8("hello whisper room");
const associatedData = Bytes.fromUtf8("header");

describe("Aead (XChaCha20-Poly1305)", () => {
  it("decrypts what it encrypts", () => {
    const sealed = Aead.encrypt(key, plaintext, associatedData);

    expect(Aead.decrypt(key, sealed, associatedData)).toEqual(plaintext);
  });

  it("uses a fresh nonce for every encryption", () => {
    const first = Aead.encrypt(key, plaintext, associatedData);
    const second = Aead.encrypt(key, plaintext, associatedData);

    expect(Bytes.equal(first, second)).toBe(false);
  });

  it("rejects a tampered ciphertext", () => {
    const sealed = Aead.encrypt(key, plaintext, associatedData);
    const lastIndex = sealed.length - 1;
    sealed[lastIndex] = sealed[lastIndex]! ^ 0x01;

    expect(() => Aead.decrypt(key, sealed, associatedData)).toThrow(DecryptionError);
  });

  it("rejects different associated data", () => {
    const sealed = Aead.encrypt(key, plaintext, associatedData);
    const otherData = Bytes.fromUtf8("other header");

    expect(() => Aead.decrypt(key, sealed, otherData)).toThrow(DecryptionError);
  });

  it("rejects the wrong key", () => {
    const sealed = Aead.encrypt(key, plaintext, associatedData);
    const otherKey = Bytes.random(Aead.KEY_LENGTH);

    expect(() => Aead.decrypt(otherKey, sealed, associatedData)).toThrow(DecryptionError);
  });

  it("rejects input too short to hold a nonce and tag", () => {
    const tooShort = new Uint8Array(10);

    expect(() => Aead.decrypt(key, tooShort, associatedData)).toThrow(DecryptionError);
  });

  it("rejects a key of the wrong length", () => {
    const shortKey = new Uint8Array(16);

    expect(() => Aead.encrypt(shortKey, plaintext, associatedData)).toThrow(CryptoError);
  });

  it("seals and opens with a caller-supplied nonce", () => {
    const nonce = Bytes.random(Aead.NONCE_LENGTH);
    const ciphertext = Aead.seal(key, nonce, plaintext, associatedData);

    expect(ciphertext).toHaveLength(plaintext.length + Aead.TAG_LENGTH);
    expect(Aead.open(key, nonce, ciphertext, associatedData)).toEqual(plaintext);
  });

  it("fails to open with a different nonce", () => {
    const nonce = Bytes.random(Aead.NONCE_LENGTH);
    const otherNonce = Bytes.random(Aead.NONCE_LENGTH);
    const ciphertext = Aead.seal(key, nonce, plaintext, associatedData);

    expect(() => Aead.open(key, otherNonce, ciphertext, associatedData)).toThrow(DecryptionError);
  });
});
