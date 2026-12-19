// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { HostKeys, type ResumeRequest, type ResumeResult } from "@whisper-room/protocol";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { ChatChannel } from "./chat-channel";
import { ChatSessions } from "./chat-sessions";
import { Resumer } from "./resumer";

const RESUMED: ResumeResult = { role: "host", expiresAt: 1, peerJoined: false, peerOnline: false };

/** Stands in for the relay: the test fires `hello` by hand and picks each answer. */
class FakeRelay {
  private hello: (() => void) | null = null;
  readonly resume = vi.fn(async (_request: ResumeRequest) => RESUMED);

  onHello(listener: () => void): () => void {
    this.hello = listener;
    return () => (this.hello = null);
  }

  greet(): void {
    this.hello?.();
  }
}

function storeWith(...chatIds: string[]) {
  const sessions = new ChatSessions();
  for (const chatId of chatIds) {
    const channel = ChatChannel.forHost(HostKeys.generate());
    const session = { chatId, role: "host" as const, token: `token-${chatId}`, expiresAt: 1 };
    sessions.save({ ...session, peer: null, messages: [], channel });
  }
  return sessions;
}

function setUp(...chatIds: string[]) {
  const relay = new FakeRelay();
  const sessions = storeWith(...chatIds);
  const resumer = new Resumer(relay, sessions);
  resumer.start();
  return { relay, sessions, resumer };
}

const refusal = (code: "CHAT_NOT_FOUND" | "UNAUTHORIZED") =>
  new RelayRequestError({ code, message: "no" });

describe("Resumer", () => {
  it("resumes every stored chat with its token once loaded and connected", async () => {
    const { relay, resumer } = setUp("a", "b");
    relay.greet();
    await resumer.loaded();
    expect(relay.resume.mock.calls.map(([request]) => request)).toEqual([
      { chatId: "a", token: "token-a" },
      { chatId: "b", token: "token-b" },
    ]);
  });

  it("waits for the connection when the chats load first", async () => {
    const { relay, resumer } = setUp("a");
    await resumer.loaded();
    expect(relay.resume).not.toHaveBeenCalled();
    relay.greet();
    expect(relay.resume).toHaveBeenCalledTimes(1);
  });

  it("resumes again after every reconnect", async () => {
    const { relay, resumer } = setUp("a");
    await resumer.loaded();
    relay.greet();
    relay.greet();
    expect(relay.resume).toHaveBeenCalledTimes(2);
  });

  it("takes the other person's presence from the relay's answer", async () => {
    const { relay, sessions, resumer } = setUp("a");
    relay.resume.mockResolvedValue({ ...RESUMED, peerOnline: true });
    relay.greet();
    await resumer.loaded();
    expect(sessions.get("a")?.peerOnline).toBe(true);
  });

  it("hands each reclaimed chat on, so a host's unsent profile can go out", async () => {
    const relay = new FakeRelay();
    const sessions = storeWith("a", "b");
    const afterResume = vi.fn();
    const resumer = new Resumer(relay, sessions, Date, afterResume);
    resumer.start();
    relay.resume.mockImplementation(async ({ chatId }) => {
      if (chatId === "b") throw new Error("timeout");
      return RESUMED;
    });
    relay.greet();
    await resumer.loaded();
    expect(afterResume.mock.calls).toEqual([["a"]]);
  });

  it("ends a chat the relay no longer has", async () => {
    const { relay, sessions, resumer } = setUp("gone", "alive");
    relay.resume.mockImplementation(async ({ chatId }) => {
      if (chatId === "gone") throw refusal("CHAT_NOT_FOUND");
      return RESUMED;
    });
    relay.greet();
    await resumer.loaded();
    expect(sessions.get("gone")).toBeUndefined();
    expect(sessions.endReason("gone")).toBe("expired");
    expect(sessions.get("alive")).toBeDefined();
  });

  it("calls a chat that vanished with time left ended, not expired", async () => {
    const relay = new FakeRelay();
    const sessions = storeWith("a");
    sessions.save({ ...sessions.get("a")!, expiresAt: 5_000 });
    const resumer = new Resumer(relay, sessions, { now: () => 1_000 });
    resumer.start();
    relay.resume.mockRejectedValue(refusal("CHAT_NOT_FOUND"));
    relay.greet();
    await resumer.loaded();
    expect(sessions.endReason("a")).toBe("ended");
  });

  it("ends a chat whose seat this token doesn't hold", async () => {
    const { relay, sessions, resumer } = setUp("a");
    relay.resume.mockRejectedValue(refusal("UNAUTHORIZED"));
    relay.greet();
    await resumer.loaded();
    expect(sessions.get("a")).toBeUndefined();
  });

  it("keeps a chat when the network fails, to retry on the next connection", async () => {
    const { relay, sessions, resumer } = setUp("a");
    relay.resume.mockRejectedValueOnce(new Error("timeout"));
    relay.greet();
    await resumer.loaded();
    expect(sessions.get("a")).toBeDefined();
    relay.greet();
    expect(relay.resume).toHaveBeenCalledTimes(2);
  });
});
