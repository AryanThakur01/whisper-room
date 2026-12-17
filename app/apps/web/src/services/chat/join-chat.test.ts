// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DoubleRatchet,
  Envelope,
  HostKeys,
  KeyMismatchError,
  X3dhResponder,
  type GetBundleRequest,
  type GetBundleResult,
  type JoinRequest,
  type JoinResult,
} from "@whisper-room/protocol";
import { JoinChat } from "@/services/chat/join-chat";
import { Payload } from "@/services/chat/payload";
import type { Invite } from "@/services/chat/share-link";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const EXPIRES_AT = 1_765_800_000_000;

/** Alice's side: real keys, served the way the relay would serve them; records every join. */
class AliceRelay {
  readonly alice = HostKeys.generate();
  readonly bundleRequests: GetBundleRequest[] = [];
  readonly joins: JoinRequest[] = [];

  async getBundle(request: GetBundleRequest): Promise<GetBundleResult> {
    this.bundleRequests.push(request);
    return { bundle: this.alice.toBundle().toJSON(), expiresAt: EXPIRES_AT };
  }

  async join(request: JoinRequest): Promise<JoinResult> {
    this.joins.push(request);
    return { expiresAt: EXPIRES_AT, peerOnline: true };
  }
}

function setUp() {
  const relay = new AliceRelay();
  const invite: Invite = { chatId: CHAT_ID, fingerprint: relay.alice.fingerprint };
  return { relay, invite, joinChat: new JoinChat(relay) };
}

describe("JoinChat", () => {
  it("asks the relay for this chat's bundle", async () => {
    const { relay, invite, joinChat } = setUp();
    await joinChat.join(invite);
    expect(relay.bundleRequests).toEqual([{ chatId: CHAT_ID }]);
  });

  it("joins with a fresh 32 byte token and a first envelope carrying the handshake", async () => {
    const { relay, invite, joinChat } = setUp();
    const guest = await joinChat.join(invite);
    const [join] = relay.joins;
    expect(join?.chatId).toBe(CHAT_ID);
    expect(join?.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(join?.envelope.x3dh).toBeDefined();
    expect(guest).toMatchObject({ chatId: CHAT_ID, expiresAt: EXPIRES_AT, token: join?.token });
  });

  it("says whether the host is online", async () => {
    const { invite, joinChat } = setUp();
    expect(await joinChat.join(invite)).toMatchObject({ peerOnline: true });
  });

  it("sends a first message only Alice can read: an empty profile", async () => {
    const { relay, invite, joinChat } = setUp();
    await joinChat.join(invite);
    const envelope = Envelope.fromJSON(relay.joins[0]!.envelope);
    const handshake = X3dhResponder.accept(relay.alice, envelope.x3dh!);
    const aliceSession = DoubleRatchet.responder(handshake);
    const plaintext = aliceSession.decrypt(envelope.message);
    expect(Payload.decode(plaintext)).toEqual({ t: "profile", name: "" });
  });

  it("refuses keys that don't match the link's fingerprint, and never joins", async () => {
    const { relay, joinChat } = setUp();
    const forged: Invite = { chatId: CHAT_ID, fingerprint: HostKeys.generate().fingerprint };
    await expect(joinChat.join(forged)).rejects.toThrow(KeyMismatchError);
    expect(relay.joins).toHaveLength(0);
  });

  it("refuses a bundle whose signed prekey was swapped", async () => {
    const { relay, invite, joinChat } = setUp();
    const stranger = HostKeys.generate().toBundle().toJSON();
    const genuine = relay.alice.toBundle().toJSON();
    relay.getBundle = async () => ({
      bundle: { ...genuine, signedPreKey: stranger.signedPreKey },
      expiresAt: EXPIRES_AT,
    });
    await expect(joinChat.join(invite)).rejects.toThrow(KeyMismatchError);
  });
});
