// @vitest-environment node
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { HostKeys } from "@whisper-room/protocol";
import { ChatChannel } from "../chat/chat-channel";
import type { ChatMessage, ChatSession } from "../chat/chat-sessions";
import { GuestMessages } from "../chat/guest-messages.test-helper";
import { ChatPersistence, type StoredChat } from "./chat-persistence";
import { ChatVault } from "./chat-vault";

const NOW = 1_765_800_000_000;
const HOUR = 60 * 60 * 1000;
let databases = 0;

async function freshPersistence() {
  const vault = await ChatVault.open<StoredChat>(`persistence-test-${++databases}`);
  return { vault, persistence: new ChatPersistence(vault, () => NOW) };
}

function hostChat(chatId: string, overrides: Partial<ChatSession> = {}) {
  const hostKeys = HostKeys.generate();
  const channel = ChatChannel.forHost(hostKeys);
  const session: ChatSession = {
    chatId,
    role: "host",
    token: "t",
    expiresAt: NOW + HOUR,
    peer: null,
    messages: [],
    channel,
    ...overrides,
  };
  return { session, guest: GuestMessages.for(hostKeys) };
}

const message = (status: ChatMessage["status"]): ChatMessage => ({
  id: status,
  body: "hi",
  ts: NOW,
  from: "me",
  status,
});

describe("ChatPersistence", () => {
  it("saves a chat and loads it back with a channel that still decrypts", async () => {
    const { persistence } = await freshPersistence();
    const { session, guest } = hostChat("c1", { peer: { name: "Guest" } });
    persistence.save(session);
    await persistence.flush();
    const [loaded] = await persistence.load();
    expect(loaded).toMatchObject({
      chatId: "c1",
      role: "host",
      token: "t",
      peer: { name: "Guest" },
    });
    expect(loaded!.channel.receive(guest.next({ t: "profile", name: "" }))).toEqual({
      t: "profile",
      name: "",
    });
  });

  it("drops and deletes chats whose time is up", async () => {
    const { vault, persistence } = await freshPersistence();
    persistence.save(hostChat("live").session);
    persistence.save(hostChat("old", { expiresAt: NOW - 1 }).session);
    await persistence.flush();
    expect((await persistence.load()).map((chat) => chat.chatId)).toEqual(["live"]);
    expect(await vault.get("old")).toBeUndefined();
  });

  it("starts every restored chat offline, until the relay says otherwise", async () => {
    const { persistence } = await freshPersistence();
    persistence.save(hostChat("c1", { peerOnline: true }).session);
    await persistence.flush();
    const [loaded] = await persistence.load();
    expect(loaded!.peerOnline).toBe(false);
  });

  it("marks messages that never got confirmed as not sent", async () => {
    const { persistence } = await freshPersistence();
    const messages = [message("sending"), message("sent")];
    persistence.save(hostChat("c1", { messages }).session);
    await persistence.flush();
    const [loaded] = await persistence.load();
    expect(loaded!.messages.map((m) => m.status)).toEqual(["failed", "sent"]);
  });

  it("removes a chat's record", async () => {
    const { vault, persistence } = await freshPersistence();
    persistence.save(hostChat("c1").session);
    persistence.remove("c1");
    await persistence.flush();
    expect(await vault.get("c1")).toBeUndefined();
  });

  it("keeps the latest of several quick saves, even when an earlier one is slower", async () => {
    let stored: StoredChat | undefined;
    let calls = 0;
    const slowFirstVault = {
      async put(record: StoredChat) {
        const delay = ++calls === 1 ? 30 : 0;
        await new Promise((resolve) => setTimeout(resolve, delay));
        stored = record;
      },
      async delete() {},
      async list() {
        return stored ? [stored] : [];
      },
    };
    const persistence = new ChatPersistence(slowFirstVault, () => NOW);
    const { session } = hostChat("c1");
    persistence.save({ ...session, messages: [message("sent")] });
    persistence.save({ ...session, messages: [message("sent"), message("received")] });
    await persistence.flush();
    // Give any out-of-order write time to land before checking.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stored?.messages).toHaveLength(2);
  });
});
