// @vitest-environment node
import { describe, expect, it } from "vitest";
import { PreKeyBundle, type CreateRequest, type CreateResult } from "@whisper-room/protocol";
import { ChatSessions } from "./chat-sessions";
import { GuestMessages } from "./guest-messages.test-helper";
import { StartChat } from "./start-chat";

const ORIGIN = "https://whisperroom.app";
const CREATED: CreateResult = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", expiresAt: 1_765_800_000_000 };
const PROFILE = { t: "profile", name: "" } as const;

/** Stands in for the relay and remembers what it was asked. */
class RecordingRelay {
  readonly requests: CreateRequest[] = [];

  async createChat(request: CreateRequest): Promise<CreateResult> {
    this.requests.push(request);
    return CREATED;
  }
}

const STARTED_AT = 1_765_800_000_000;

async function startChat(lifetimeHours = 24) {
  const relay = new RecordingRelay();
  const sessions = new ChatSessions();
  const clock = { now: () => STARTED_AT };
  const chat = await new StartChat(relay, ORIGIN, sessions, clock).run(lifetimeHours);
  const fingerprint = new URL(chat.link).hash.slice(1);
  return { chat, sessions, fingerprint, request: relay.requests[0]! };
}

describe("StartChat", () => {
  it("returns the relay's chat id and expiry with the share link", async () => {
    const { chat, fingerprint } = await startChat();
    expect(chat).toMatchObject(CREATED);
    expect(chat.link).toBe(`${ORIGIN}/chats/${CREATED.chatId}#${fingerprint}`);
  });

  it("builds a link whose fingerprint verifies the bundle it sent", async () => {
    const { request, fingerprint } = await startChat();
    expect(() => PreKeyBundle.fromJSON(request.bundle).verify(fingerprint)).not.toThrow();
  });

  it("asks for the chosen lifetime with a fresh 32 byte token", async () => {
    const { request } = await startChat(6);
    expect(request.lifetimeHours).toBe(6);
    expect(request.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("never sends private keys", async () => {
    const { request } = await startChat();
    const fields = Object.keys(request.bundle).sort();
    expect(fields).toEqual(["identityKey", "oneTimePreKey", "signedPreKey"]);
  });

  it("keeps the host's session with its token and link, and no guest yet", async () => {
    const { sessions, request, chat } = await startChat();
    const session = sessions.get(CREATED.chatId);
    expect(session).toMatchObject({ role: "host", token: request.token, peer: null });
    expect(session?.expiresAt).toBe(CREATED.expiresAt);
    expect(session?.link).toBe(chat.link);
    expect(session?.startedAt).toBe(STARTED_AT);
    expect(session?.myName).toBe("");
  });

  it("keeps the private keys that match the bundle it sent", async () => {
    const { sessions, request, fingerprint } = await startChat();
    const guest = new GuestMessages(request.bundle, fingerprint);
    const session = sessions.get(CREATED.chatId);
    expect(session?.channel.receive(guest.next(PROFILE))).toEqual(PROFILE);
  });

  it("keeps the host's name, cleaned, to send once the guest arrives", async () => {
    const relay = new RecordingRelay();
    const sessions = new ChatSessions();
    await new StartChat(relay, ORIGIN, sessions).run(24, "  Alice  ");
    expect(sessions.get(CREATED.chatId)?.myName).toBe("Alice");
  });
});
