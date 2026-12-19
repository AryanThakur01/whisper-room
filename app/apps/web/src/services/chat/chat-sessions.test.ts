import { describe, expect, it, vi } from "vitest";
import { HostKeys } from "@whisper-room/protocol";
import { ChatChannel } from "./chat-channel";
import {
  ChatSessions,
  isWaitingForGuest,
  type ChatMessage,
  type ChatSession,
} from "./chat-sessions";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const HELLO: ChatMessage = { id: "m1", body: "hello", ts: 1, from: "me", status: "sending" };

function hostSession(chatId = CHAT_ID): ChatSession {
  const channel = ChatChannel.forHost(HostKeys.generate());
  return { role: "host", chatId, token: "t", expiresAt: 1, peer: null, messages: [], channel };
}

function storeWithChat() {
  const sessions = new ChatSessions();
  sessions.save(hostSession());
  return sessions;
}

describe("ChatSessions", () => {
  it("keeps a session by chat id, and has nothing for an unknown chat", () => {
    const sessions = new ChatSessions();
    const session = hostSession();
    sessions.save(session);
    expect(sessions.get(CHAT_ID)).toBe(session);
    expect(sessions.get("other")).toBeUndefined();
  });

  it("records who the other person is in a new session object", () => {
    const sessions = storeWithChat();
    const before = sessions.get(CHAT_ID);
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    expect(sessions.get(CHAT_ID)?.peer).toEqual({ name: "Guest" });
    expect(sessions.get(CHAT_ID)).not.toBe(before);
  });

  it("adds messages in order", () => {
    const sessions = storeWithChat();
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.addMessage(CHAT_ID, { ...HELLO, id: "m2" });
    expect(sessions.get(CHAT_ID)?.messages.map((message) => message.id)).toEqual(["m1", "m2"]);
  });

  it("changes one message's status", () => {
    const sessions = storeWithChat();
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.addMessage(CHAT_ID, { ...HELLO, id: "m2" });
    sessions.setStatus(CHAT_ID, "m1", "sent");
    const statuses = sessions.get(CHAT_ID)?.messages.map((message) => message.status);
    expect(statuses).toEqual(["sent", "sending"]);
  });

  it("tells a chat's subscribers about every change, and only that chat's", () => {
    const sessions = storeWithChat();
    sessions.save(hostSession("other"));
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener);
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.setPeer("other", { name: "Guest" });
    expect(listener).toHaveBeenCalledOnce();
  });

  it("stops telling a subscriber once it unsubscribes", () => {
    const sessions = storeWithChat();
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener)();
    sessions.addMessage(CHAT_ID, HELLO);
    expect(listener).not.toHaveBeenCalled();
  });

  it("forgets a chat's keys and messages when it ends, and says so", () => {
    const sessions = storeWithChat();
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener);
    sessions.end(CHAT_ID, "expired");
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    expect(listener).toHaveBeenCalledOnce();
  });

  it("remembers only why a chat ended", () => {
    const sessions = storeWithChat();
    expect(sessions.endReason(CHAT_ID)).toBeUndefined();
    sessions.end(CHAT_ID, "expired");
    expect(sessions.endReason(CHAT_ID)).toBe("expired");
  });
});

describe("ChatSessions with persistence", () => {
  function persistedStore() {
    const persistence = { save: vi.fn(), remove: vi.fn() };
    const sessions = new ChatSessions();
    sessions.persistTo(persistence);
    return { sessions, persistence };
  }

  it("saves a chat on every change, with its latest state", () => {
    const { sessions, persistence } = persistedStore();
    sessions.save(hostSession());
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    sessions.addMessage(CHAT_ID, HELLO);
    sessions.setStatus(CHAT_ID, "m1", "sent");
    expect(persistence.save).toHaveBeenCalledTimes(4);
    const latest = persistence.save.mock.calls.at(-1)![0] as ChatSession;
    expect(latest.messages[0]?.status).toBe("sent");
  });

  it("removes a chat's record when it ends", () => {
    const { sessions, persistence } = persistedStore();
    sessions.save(hostSession());
    sessions.end(CHAT_ID, "expired");
    expect(persistence.remove).toHaveBeenCalledWith(CHAT_ID);
  });

  it("saves nothing before persistence is turned on", () => {
    const persistence = { save: vi.fn(), remove: vi.fn() };
    const sessions = new ChatSessions();
    sessions.save(hostSession());
    sessions.persistTo(persistence);
    expect(persistence.save).not.toHaveBeenCalled();
  });
});

describe("ChatSessions.all", () => {
  it("lists every live chat and drops ended ones", () => {
    const sessions = new ChatSessions();
    sessions.save(hostSession());
    sessions.save({ ...hostSession(), chatId: "other" });
    sessions.end(CHAT_ID, "expired");
    expect(sessions.all().map((session) => session.chatId)).toEqual(["other"]);
  });
});

describe("ChatSessions.subscribeAll", () => {
  it("hears every chat's changes, including a new chat and an ended one", () => {
    const sessions = new ChatSessions();
    const listener = vi.fn();
    const stop = sessions.subscribeAll(listener);
    sessions.save(hostSession());
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    sessions.end(CHAT_ID, "expired");
    stop();
    sessions.save(hostSession("other"));
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("returns the same list until something changes, so React can tell", () => {
    const sessions = storeWithChat();
    const first = sessions.all();
    expect(sessions.all()).toBe(first);
    sessions.setPeer(CHAT_ID, { name: "Guest" });
    expect(sessions.all()).not.toBe(first);
  });
});

describe("isWaitingForGuest", () => {
  it("is true only for a host whose guest isn't known yet", () => {
    expect(isWaitingForGuest(hostSession())).toBe(true);
    expect(isWaitingForGuest({ ...hostSession(), peer: { name: "Guest" } })).toBe(false);
    expect(isWaitingForGuest({ ...hostSession(), role: "guest" })).toBe(false);
  });
});

describe("ChatSessions presence", () => {
  it("records whether the other person is online, and tells listeners", () => {
    const sessions = storeWithChat();
    const listener = vi.fn();
    sessions.subscribe(CHAT_ID, listener);
    sessions.setPeerOnline(CHAT_ID, true);
    expect(sessions.get(CHAT_ID)?.peerOnline).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("saves nothing when presence didn't change", () => {
    const persistence = { save: vi.fn(), remove: vi.fn() };
    const sessions = storeWithChat();
    sessions.persistTo(persistence);
    sessions.setPeerOnline(CHAT_ID, true);
    sessions.setPeerOnline(CHAT_ID, true);
    expect(persistence.save).toHaveBeenCalledTimes(1);
  });

  it("marks everyone offline when this browser loses its connection", () => {
    const sessions = storeWithChat();
    sessions.save({ ...hostSession("other"), peerOnline: true });
    sessions.setPeerOnline(CHAT_ID, true);
    sessions.markAllOffline();
    expect(sessions.all().map((session) => session.peerOnline)).toEqual([false, false]);
  });
});

describe("ChatSessions.endMissing", () => {
  it("calls a missing chat expired once its time is up", () => {
    const sessions = new ChatSessions();
    sessions.save({ ...hostSession(), expiresAt: 100 });
    sessions.endMissing(CHAT_ID, 100);
    expect(sessions.endReason(CHAT_ID)).toBe("expired");
  });

  it("calls it ended while time was still left, since someone ended it", () => {
    const sessions = new ChatSessions();
    sessions.save({ ...hostSession(), expiresAt: 100 });
    sessions.endMissing(CHAT_ID, 99);
    expect(sessions.endReason(CHAT_ID)).toBe("ended");
    expect(sessions.get(CHAT_ID)).toBeUndefined();
  });
});
