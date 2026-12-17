import { beforeAll, describe, expect, it } from "vitest";
import {
  PreKeyBundle,
  Sodium,
  type CreateRequest,
  type CreateResult,
} from "@whisper-room/protocol";
import { StartChat } from "@/services/chat/start-chat";

const ORIGIN = "https://whisperroom.app";
const CREATED: CreateResult = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", expiresAt: 1_765_800_000_000 };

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
  const chat = await new StartChat(relay, ORIGIN).run();
  return { chat, request: relay.requests[0]! };
}

beforeAll(() => Sodium.init());

describe("StartChat", () => {
  it("sends the public bundle of the keys it keeps", async () => {
    const { chat, request } = await startChat();
    expect(request.bundle).toEqual(chat.hostKeys.toBundle().toJSON());
  });

  it("builds a link whose fingerprint verifies the bundle it sent", async () => {
    const { chat, request } = await startChat();
    const fingerprint = new URL(chat.link).hash.slice(1);
    expect(() => PreKeyBundle.fromJSON(request.bundle).verify(fingerprint)).not.toThrow();
  });

  it("asks for 24 hours with a fresh 32 byte token", async () => {
    const { chat, request } = await startChat();
    expect(request.lifetimeHours).toBe(24);
    expect(request.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(chat.token).toBe(request.token);
  });

  it("returns the relay's chat id and expiry with the share link", async () => {
    const { chat } = await startChat();
    expect(chat).toMatchObject(CREATED);
    expect(chat.link).toBe(`${ORIGIN}/r/${CREATED.chatId}#${chat.hostKeys.fingerprint}`);
  });
});
