import { describe, expect, it } from "vitest";
import { Bytes, type DoubleRatchet, RatchetError } from "../../src";
import { createSessionPair } from "./session-pair";

const text = (value: string) => Bytes.fromUtf8(value);

/** Encrypts `count` numbered messages from one side. */
const sendMany = (sender: DoubleRatchet, count: number) =>
  Array.from({ length: count }, (_, index) => sender.encrypt(text(`message ${index}`)));

describe("Out of order delivery", () => {
  it("decrypts messages of one chain in any order", () => {
    const { guest, host } = createSessionPair();
    const messages = sendMany(guest, 4);
    const reversed = [...messages].reverse();

    expect(reversed.map((message) => host.decrypt(message))).toEqual(
      ["message 3", "message 2", "message 1", "message 0"].map(text),
    );
  });

  it("decrypts a late message from a chain the conversation has moved past", () => {
    const { guest, host } = createSessionPair();
    const [late, onTime] = sendMany(guest, 2);
    host.decrypt(onTime!);
    guest.decrypt(host.encrypt(text("reply")));
    host.decrypt(guest.encrypt(text("next turn")));

    expect(host.decrypt(late!)).toEqual(text("message 0"));
  });

  it("recovers messages missed just before the turn changed", () => {
    const { guest, host } = createSessionPair();
    const [first, missed] = sendMany(guest, 2);
    host.decrypt(first!);
    guest.decrypt(host.encrypt(text("reply")));
    host.decrypt(guest.encrypt(text("next turn")));

    expect(host.decrypt(missed!)).toEqual(text("message 1"));
  });

  it("rejects a message delivered twice", () => {
    const { guest, host } = createSessionPair();
    const [first, second] = sendMany(guest, 2);
    host.decrypt(second!);
    host.decrypt(first!);

    expect(() => host.decrypt(first!)).toThrow(RatchetError);
    expect(() => host.decrypt(second!)).toThrow(RatchetError);
  });

  it("accepts a gap of up to 1,000 messages", () => {
    const { guest, host } = createSessionPair();
    const messages = sendMany(guest, 1001);

    expect(host.decrypt(messages[1000]!)).toEqual(text("message 1000"));
  });

  it("rejects a gap of more than 1,000 messages", () => {
    const { guest, host } = createSessionPair();
    const messages = sendMany(guest, 1002);

    expect(() => host.decrypt(messages[1001]!)).toThrow(RatchetError);
  });

  it("keeps its skipped keys when an out of order message fails", () => {
    const { guest, host } = createSessionPair();
    const messages = sendMany(guest, 3);
    const tampered = { ...messages[2]!, ciphertext: messages[2]!.ciphertext.slice() };
    tampered.ciphertext[0] = tampered.ciphertext[0]! ^ 0x01;

    expect(() => host.decrypt(tampered)).toThrow();
    expect(messages.map((message) => host.decrypt(message))).toHaveLength(3);
  });
});
