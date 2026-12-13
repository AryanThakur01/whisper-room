import { describe, expect, it } from "vitest";
import { Aead, Bytes, DecryptionError, MessageHeader, RatchetError } from "../../src";
import { createSessionPair } from "./session-pair";

const text = (value: string) => Bytes.fromUtf8(value);

describe("DoubleRatchet", () => {
  it("lets the host read the guest's first message", () => {
    const { guest, host } = createSessionPair();
    const message = guest.encrypt(text("hi"));

    expect(host.decrypt(message)).toEqual(text("hi"));
  });

  it("does not let the host send before the guest's first message arrives", () => {
    const { host } = createSessionPair();

    expect(() => host.encrypt(text("too early"))).toThrow(RatchetError);
  });

  it("carries a conversation in both directions", () => {
    const { guest, host } = createSessionPair();
    const turns = ["hi", "hello", "how are you", "good", "great"];

    turns.forEach((line, index) => {
      const [sender, receiver] = index % 2 === 0 ? [guest, host] : [host, guest];
      expect(receiver.decrypt(sender.encrypt(text(line)))).toEqual(text(line));
    });
  });

  it("delivers several messages in a row from one side", () => {
    const { guest, host } = createSessionPair();
    const messages = ["one", "two", "three"].map((line) => guest.encrypt(text(line)));

    expect(messages.map((message) => host.decrypt(message))).toEqual(
      ["one", "two", "three"].map(text),
    );
  });

  it("keeps the ratchet key within a run and changes it when the turn changes", () => {
    const { guest, host } = createSessionPair();
    const first = guest.encrypt(text("one"));
    const second = guest.encrypt(text("two"));
    host.decrypt(first);
    host.decrypt(second);
    const reply = host.encrypt(text("three"));
    guest.decrypt(reply);
    const nextTurn = guest.encrypt(text("four"));

    expect(second.header.ratchetKey).toEqual(first.header.ratchetKey);
    expect(Bytes.equal(nextTurn.header.ratchetKey, first.header.ratchetKey)).toBe(false);
    expect(nextTurn.header.previousChainLength).toBe(2);
  });

  it("uses a new message key for every message", () => {
    const { guest } = createSessionPair();
    const first = guest.encrypt(text("same"));
    const second = guest.encrypt(text("same"));

    expect(Bytes.equal(first.ciphertext, second.ciphertext)).toBe(false);
  });

  it("rejects a tampered ciphertext and keeps working afterwards", () => {
    const { guest, host } = createSessionPair();
    const message = guest.encrypt(text("hi"));
    const tampered = { ...message, ciphertext: message.ciphertext.slice() };
    tampered.ciphertext[0] = tampered.ciphertext[0]! ^ 0x01;

    expect(() => host.decrypt(tampered)).toThrow(DecryptionError);
    expect(host.decrypt(message)).toEqual(text("hi"));
  });

  it("rejects a tampered header, because the header is authenticated", () => {
    const { guest, host } = createSessionPair();
    const message = guest.encrypt(text("hi"));
    const header = new MessageHeader({ ...message.header, previousChainLength: 5 });

    expect(() => host.decrypt({ ...message, header })).toThrow(DecryptionError);
  });

  it("cannot read messages from another chat", () => {
    const first = createSessionPair();
    const second = createSessionPair();
    const message = first.guest.encrypt(text("hi"));

    expect(() => second.host.decrypt(message)).toThrow(DecryptionError);
  });

  it("rejects a message on a chain it has no receiving keys for", () => {
    const { guest, hostSignedPreKey } = createSessionPair();
    const ownMessage = guest.encrypt(text("hi"));
    const forged = new MessageHeader({ ...ownMessage.header, ratchetKey: hostSignedPreKey });

    expect(() => guest.decrypt({ ...ownMessage, header: forged })).toThrow(RatchetError);
  });

  it("hides the message length within 256-byte blocks", () => {
    const { guest } = createSessionPair();
    const short = guest.encrypt(text("hi"));
    const longer = guest.encrypt(text("a".repeat(200)));

    expect(short.ciphertext).toHaveLength(256 + Aead.TAG_LENGTH);
    expect(longer.ciphertext).toHaveLength(short.ciphertext.length);
  });
});
