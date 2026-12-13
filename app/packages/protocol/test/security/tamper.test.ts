import { describe, expect, it } from "vitest";
import { Bytes, type EnvelopeJson } from "../../src";
import { WireSession } from "./wire-session";

/** Flips one bit of a base64url value at the given byte. */
const flipBit = (value: string, byteIndex: number): string => {
  const bytes = Bytes.fromBase64Url(value);
  bytes[byteIndex] = bytes[byteIndex]! ^ 0x01;
  return Bytes.toBase64Url(bytes);
};

/** Starts a chat where the host has read one message, so both sides have chains. */
const establishedChat = () => {
  const chat = WireSession.start();
  chat.receive(chat.host, chat.send(chat.guest, "hello"));
  return chat;
};

describe("Tampered messages are rejected (R17)", () => {
  it("rejects a flipped bit anywhere in the ciphertext", () => {
    const chat = establishedChat();
    const json = chat.send(chat.guest, "pay 10");
    const length = Bytes.fromBase64Url(json.ciphertext).length;
    const positions = [0, Math.floor(length / 2), length - 1];

    positions.forEach((position) => {
      chat.expectRejected(chat.host, { ...json, ciphertext: flipBit(json.ciphertext, position) });
    });
    expect(chat.receive(chat.host, json)).toBe("pay 10");
  });

  it("rejects a changed header field", () => {
    const chat = establishedChat();
    const json = chat.send(chat.guest, "hi");
    const changedHeaders: EnvelopeJson["header"][] = [
      { ...json.header, dh: flipBit(json.header.dh, 0) },
      { ...json.header, pn: json.header.pn + 1 },
      { ...json.header, n: json.header.n + 1 },
    ];

    changedHeaders.forEach((header) => chat.expectRejected(chat.host, { ...json, header }));
  });

  it("rejects a truncated or empty ciphertext", () => {
    const chat = establishedChat();
    const json = chat.send(chat.guest, "hi");
    const truncated = Bytes.toBase64Url(Bytes.fromBase64Url(json.ciphertext).subarray(0, 20));

    chat.expectRejected(chat.host, { ...json, ciphertext: truncated });
    chat.expectRejected(chat.host, { ...json, ciphertext: "" });
  });

  it("rejects a ciphertext moved under another message's header", () => {
    const chat = establishedChat();
    const first = chat.send(chat.guest, "first");
    const second = chat.send(chat.guest, "second");

    chat.expectRejected(chat.host, { ...second, ciphertext: first.ciphertext });
  });

  it("rejects a message reflected back to its sender", () => {
    const chat = establishedChat();
    const own = chat.send(chat.guest, "mine");

    chat.expectRejected(chat.guest, own);
  });

  it("rejects a message from another chat", () => {
    const chat = establishedChat();
    const otherChat = establishedChat();

    chat.expectRejected(chat.host, otherChat.send(otherChat.guest, "wrong room"));
  });

  it("rejects a header claiming a huge gap without storing any keys", () => {
    const chat = establishedChat();
    const json = chat.send(chat.guest, "hi");

    chat.expectRejected(chat.host, { ...json, header: { ...json.header, n: 50_000 } });
    expect(chat.receive(chat.host, json)).toBe("hi");
  });
});
