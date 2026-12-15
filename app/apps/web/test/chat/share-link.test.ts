import { describe, expect, it } from "vitest";
import { ShareLink } from "@/chat/share-link";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";
const FINGERPRINT = "Xf3a9Lq0VbM2rT8wYc1eHg";

describe("ShareLink", () => {
  it("puts the chat id in the path and the fingerprint after #", () => {
    const link = ShareLink.build("https://whisperroom.app", CHAT_ID, FINGERPRINT);
    expect(link).toBe(`https://whisperroom.app/r/${CHAT_ID}#${FINGERPRINT}`);
  });
});
