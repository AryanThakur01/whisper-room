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

async function startChat() {
  const relay = new RecordingRelay();
  const sessions = new ChatSessions();
  const chat = await new StartChat(relay, ORIGIN, sessions).run();
  const fingerprint = new URL(chat.link).hash.slice(1);
  return { chat, sessions, fingerprint, request: relay.requests[0]! };
}

describe("StartChat", () => {
  it("returns the relay's chat id and expiry with the share link", async () => {
    const { chat, fingerprint } = await startChat();
    expect(chat).toMatchObject(CREATED);
    expect(chat.link).toBe(`${ORIGIN}/r/${CREATED.chatId}#${fingerprint}`);
  });

  it("builds a link whose fingerprint verifies the bundle it sent", async () => {
    const { request, fingerprint } = await startChat();
    expect(() => PreKeyBundle.fromJSON(request.bundle).verify(fingerprint)).not.toThrow();
  });

  it("asks for the default 24 hour lifetime with a fresh 32 byte token", async () => {
    const { request } = await startChat();
    expect(request.lifetimeHours).toBe(24);
    expect(request.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("never sends private keys", async () => {
    const { request } = await startChat();
    const fields = Object.keys(request.bundle).sort();
    expect(fields).toEqual(["identityKey", "oneTimePreKey", "signedPreKey"]);
  });

  it("keeps the host's session in memory, with the token it sent and no guest yet", async () => {
    const { sessions, request } = await startChat();
    const session = sessions.get(CREATED.chatId);
    expect(session).toMatchObject({ role: "host", token: request.token, peer: null });
    expect(session?.expiresAt).toBe(CREATED.expiresAt);
  });

  it("keeps the private keys that match the bundle it sent", async () => {
    const { sessions, request, fingerprint } = await startChat();
    const guest = new GuestMessages(request.bundle, fingerprint);
    const session = sessions.get(CREATED.chatId);
    if (session?.role !== "host") throw new Error("No host session");
    expect(session.channel.receive(guest.next(PROFILE))).toEqual(PROFILE);
  });
});
