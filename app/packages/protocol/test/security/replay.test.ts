import { describe, expect, it } from "vitest";
import { WireSession } from "./wire-session";

describe("Replayed messages are rejected (R18)", () => {
  it("rejects the same message delivered again right away", () => {
    const chat = WireSession.start();
    const json = chat.send(chat.guest, "once");
    chat.receive(chat.host, json);

    chat.expectRejected(chat.host, json);
  });

  it("rejects a replay after later messages in the same chain", () => {
    const chat = WireSession.start();
    const first = chat.send(chat.guest, "one");
    chat.receive(chat.host, first);
    chat.receive(chat.host, chat.send(chat.guest, "two"));

    chat.expectRejected(chat.host, first);
  });

  it("rejects a replay of a late message once it has been read", () => {
    const chat = WireSession.start();
    const late = chat.send(chat.guest, "late");
    chat.receive(chat.host, chat.send(chat.guest, "early"));
    chat.receive(chat.host, late);

    chat.expectRejected(chat.host, late);
  });

  it("rejects a replay from a chain the conversation has moved past", () => {
    const chat = WireSession.start();
    const old = chat.send(chat.guest, "old turn");
    chat.receive(chat.host, old);
    chat.receive(chat.guest, chat.send(chat.host, "reply"));
    chat.receive(chat.host, chat.send(chat.guest, "new turn"));

    chat.expectRejected(chat.host, old);
  });

  it("rejects a replay in the other direction too", () => {
    const chat = WireSession.start();
    chat.receive(chat.host, chat.send(chat.guest, "hi"));
    const reply = chat.send(chat.host, "hello");
    expect(chat.receive(chat.guest, reply)).toBe("hello");

    chat.expectRejected(chat.guest, reply);
  });
});
