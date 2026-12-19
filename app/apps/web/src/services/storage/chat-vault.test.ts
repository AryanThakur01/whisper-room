// @vitest-environment node
import "fake-indexeddb/auto";
import { openDB } from "idb";
import { describe, expect, it } from "vitest";
import { ChatVault } from "./chat-vault";

interface Note {
  chatId: string;
  body: string;
}

let databases = 0;
const freshName = () => `vault-test-${++databases}`;
const note = (chatId: string, body = "a secret message"): Note => ({ chatId, body });

describe("ChatVault", () => {
  it("saves a record and reads it back", async () => {
    const vault = await ChatVault.open<Note>(freshName());
    await vault.put(note("c1"));
    expect(await vault.get("c1")).toEqual(note("c1"));
    expect(await vault.get("missing")).toBeUndefined();
  });

  it("lists every record and deletes one", async () => {
    const vault = await ChatVault.open<Note>(freshName());
    await vault.put(note("c1"));
    await vault.put(note("c2"));
    await vault.delete("c1");
    expect(await vault.list()).toEqual([note("c2")]);
  });

  it("replaces a record saved again under the same chat", async () => {
    const vault = await ChatVault.open<Note>(freshName());
    await vault.put(note("c1", "first"));
    await vault.put(note("c1", "second"));
    expect(await vault.list()).toEqual([note("c1", "second")]);
  });

  it("keeps records across reopening, like a page reload", async () => {
    const name = freshName();
    await (await ChatVault.open<Note>(name)).put(note("c1"));
    expect(await (await ChatVault.open<Note>(name)).get("c1")).toEqual(note("c1"));
  });

  it("stores only ciphertext, never the readable record", async () => {
    const name = freshName();
    await (await ChatVault.open<Note>(name)).put(note("c1"));
    const raw = await (await openDB(name)).get("chats", "c1");
    expect(JSON.stringify(raw)).not.toContain("a secret message");
  });

  it("keeps its key where no script can export it", async () => {
    const name = freshName();
    await ChatVault.open<Note>(name);
    const key = (await (await openDB(name)).get("keys", "vault")) as CryptoKey;
    expect(key.extractable).toBe(false);
    await expect(crypto.subtle.exportKey("raw", key)).rejects.toThrow();
  });
});
