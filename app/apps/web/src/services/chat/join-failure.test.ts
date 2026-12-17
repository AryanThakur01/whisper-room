import { describe, expect, it } from "vitest";
import { CryptoError, KeyMismatchError } from "@whisper-room/protocol";
import { JoinFailure } from "@/services/chat/join-failure";
import { RelayRequestError } from "@/services/relay/relay-request-error";

const refusal = (code: "CHAT_NOT_FOUND" | "CHAT_FULL" | "RATE_LIMITED") =>
  new RelayRequestError({ code, message: "" });

describe("JoinFailure.of", () => {
  it.each([
    ["a chat that is gone", refusal("CHAT_NOT_FOUND"), "expired"],
    ["a chat with a guest", refusal("CHAT_FULL"), "full"],
    ["keys that don't match the link", new KeyMismatchError("x"), "insecure"],
    ["a malformed bundle", new CryptoError("x"), "insecure"],
    ["any other refusal", refusal("RATE_LIMITED"), "unavailable"],
    ["a network failure", new Error("timeout"), "unavailable"],
  ])("treats %s as %s", (_, error, reason) => {
    expect(JoinFailure.of(error)).toBe(reason);
  });
});
