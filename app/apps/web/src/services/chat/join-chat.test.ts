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
import { ChatSessions } from "@/services/chat/chat-sessions";
import { JoinChat } from "@/services/chat/join-chat";
import { Payload } from "@/services/chat/payload";

const JOINED_AT = 1_765_800_000_000;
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
  const sessions = new ChatSessions();
  const joinChat = new JoinChat(relay, sessions, { now: () => JOINED_AT });
  return { relay, invite, sessions, joinChat };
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
    expect(guest).toEqual({ chatId: CHAT_ID, expiresAt: EXPIRES_AT, peerOnline: true });
  });

  it("says whether the host is online", async () => {
    const { invite, joinChat } = setUp();
    expect(await joinChat.join(invite)).toMatchObject({ peerOnline: true });
  });

  it("sends the typed name, cleaned, in that first message, and keeps it", async () => {
    const { relay, invite, joinChat, sessions } = setUp();
    await joinChat.join(invite, "  Bob\n ");
    const envelope = Envelope.fromJSON(relay.joins[0]!.envelope);
    const aliceSession = DoubleRatchet.responder(X3dhResponder.accept(relay.alice, envelope.x3dh!));
    expect(Payload.decode(aliceSession.decrypt(envelope.message))).toEqual({
      t: "profile",
      name: "Bob",
    });
    expect(sessions.get(CHAT_ID)?.myName).toBe("Bob");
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

  it("keeps the guest's session in memory, with the token it joined with", async () => {
    const { relay, invite, sessions, joinChat } = setUp();
    await joinChat.join(invite);
    const session = sessions.get(CHAT_ID);
    expect(session).toMatchObject({ role: "guest", token: relay.joins[0]!.token, peer: null });
    expect(session?.startedAt).toBe(JOINED_AT);
    expect(session?.peerOnline).toBe(true);
    expect(session?.expiresAt).toBe(EXPIRES_AT);
  });

  it("keeps a channel that decrypts the host's reply", async () => {
    const { relay, invite, sessions, joinChat } = setUp();
    await joinChat.join(invite);
    const first = Envelope.fromJSON(relay.joins[0]!.envelope);
    const aliceSession = DoubleRatchet.responder(X3dhResponder.accept(relay.alice, first.x3dh!));
    aliceSession.decrypt(first.message);
    const reply = aliceSession.encrypt(Payload.encode({ t: "profile", name: "Alice" }));
    const replyJson = new Envelope(reply).toJSON();
    const session = sessions.get(CHAT_ID);
    expect(session?.channel.receive(replyJson)).toEqual({ t: "profile", name: "Alice" });
  });

  it("keeps nothing when the keys don't match", async () => {
    const { sessions, joinChat } = setUp();
    const forged: Invite = { chatId: CHAT_ID, fingerprint: HostKeys.generate().fingerprint };
    await expect(joinChat.join(forged)).rejects.toThrow(KeyMismatchError);
    expect(sessions.get(CHAT_ID)).toBeUndefined();
  });
});
