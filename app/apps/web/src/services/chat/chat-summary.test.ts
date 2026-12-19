import { describe, expect, it } from "vitest";
import type { ChatChannel } from "./chat-channel";
import type { ChatMessage, ChatSession } from "./chat-sessions";
import { ChatSummary } from "./chat-summary";

const HOUR = 60 * 60 * 1000;
const NOW = 10 * HOUR;

function session(overrides: Partial<ChatSession> = {}): ChatSession {
  const base = { chatId: "c1", role: "guest" as const, token: "t", peer: { name: "Maya" } };
  const times = { startedAt: NOW - 6 * HOUR, expiresAt: NOW + 18 * HOUR };
  return { ...base, ...times, messages: [], channel: {} as ChatChannel, ...overrides };
}
const message = (from: ChatMessage["from"], body: string): ChatMessage => ({
  id: body,
  body,
  ts: NOW,
  from,
  status: from === "me" ? "sent" : "received",
});

describe("ChatSummary", () => {
  it("names the chat after the other person and previews the last message", () => {
    const summary = ChatSummary.of(
      session({ messages: [message("them", "hi"), message("them", "see you")] }),
      NOW,
    );
    expect(summary).toMatchObject({ title: "Maya", preview: "see you", waiting: false });
  });

  it("marks your own last message as yours", () => {
    expect(ChatSummary.of(session({ messages: [message("me", "on my way")] }), NOW).preview).toBe(
      "You: on my way",
    );
  });

  it("skips the app's own notices when previewing", () => {
    const messages = [message("them", "hi"), message("system", "A message couldn't be read")];
    expect(ChatSummary.of(session({ messages }), NOW).preview).toBe("hi");
  });

  it("says when nothing has been said yet", () => {
    expect(ChatSummary.of(session(), NOW).preview).toBe("No messages yet");
  });

  it("describes a host still waiting for someone, named by when it started", () => {
    const summary = ChatSummary.of(session({ role: "host", peer: null }), NOW);
    expect(summary.waiting).toBe(true);
    expect(summary.title).toMatch(/^Started /);
    expect(summary.preview).toBe("Waiting for someone to open the link");
  });

  it("works out how much of the chat's time is left, and flags the last hour", () => {
    expect(ChatSummary.of(session(), NOW).shareLeft).toBeCloseTo(0.75);
    expect(ChatSummary.of(session({ expiresAt: NOW + 0.5 * HOUR }), NOW).endingSoon).toBe(true);
    const savedBeforeStartTimes = session();
    delete savedBeforeStartTimes.startedAt;
    expect(ChatSummary.of(savedBeforeStartTimes, NOW).shareLeft).toBe(1);
  });
});
