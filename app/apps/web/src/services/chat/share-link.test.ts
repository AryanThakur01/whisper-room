import { describe, expect, it } from "vitest";
import { ShareLink } from "@/services/chat/share-link";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const FINGERPRINT = "Xf3a9Lq0VbM2rT8wYc1eHg";

describe("ShareLink", () => {
  it("puts the chat id in the path and the fingerprint after #", () => {
    const link = ShareLink.build("https://whisperroom.app", CHAT_ID, FINGERPRINT);
    expect(link).toBe(`https://whisperroom.app/chats/${CHAT_ID}#${FINGERPRINT}`);
  });
});

describe("ShareLink.parse", () => {
  const link = `https://whisperroom.app/chats/${CHAT_ID}#${FINGERPRINT}`;

  it("reads the chat id and the fingerprint back out of a link", () => {
    expect(ShareLink.parse(link)).toEqual({ chatId: CHAT_ID, fingerprint: FINGERPRINT });
  });

  it("still reads links from before chats moved to /chats", () => {
    const older = `https://whisperroom.app/chat/${CHAT_ID}#${FINGERPRINT}`;
    expect(ShareLink.parse(older)).toEqual({ chatId: CHAT_ID, fingerprint: FINGERPRINT });
  });

  it("reads what build() wrote", () => {
    const built = ShareLink.build("http://localhost:5173", CHAT_ID, FINGERPRINT);
    expect(ShareLink.parse(built)).toEqual({ chatId: CHAT_ID, fingerprint: FINGERPRINT });
  });

  it.each([
    ["no fingerprint", `https://whisperroom.app/chats/${CHAT_ID}`],
    ["a cut-off fingerprint", `https://whisperroom.app/chats/${CHAT_ID}#Xf3a9Lq0`],
    ["a short chat id", `https://whisperroom.app/chats/k7Qz#${FINGERPRINT}`],
    [
      "a character outside base64url",
      `https://whisperroom.app/chats/${CHAT_ID}#Xf3a9Lq0VbM2rT8wYc1e!g`,
    ],
    ["another path", `https://whisperroom.app/components#${FINGERPRINT}`],
  ])("returns null for %s", (_, broken) => {
    expect(ShareLink.parse(broken)).toBeNull();
  });
});
