import { describe, expect, it } from "vitest";
import { FailureMessage } from "./failure-message";
import { RelayRequestError } from "./relay-request-error";

const refusal = (code: "RATE_LIMITED" | "LIFETIME_NOT_ALLOWED" | "BAD_REQUEST") =>
  new RelayRequestError({ code, message: "" });

describe("FailureMessage", () => {
  it("asks the person to wait when they were rate limited, whatever they were doing", () => {
    for (const attempt of ["start", "join", "end"] as const) {
      expect(FailureMessage.of(refusal("RATE_LIMITED"), attempt)).toBe(
        "Too many tries in a short time. Wait a minute, then try again.",
      );
    }
  });

  it("asks for another lifetime when the chosen one is no longer offered", () => {
    expect(FailureMessage.of(refusal("LIFETIME_NOT_ALLOWED"), "start")).toBe(
      "That length isn't offered any more. Pick another and try again.",
    );
  });

  it.each([
    ["start", "Couldn't start a chat. Check your connection and try again."],
    ["join", "Couldn't reach Whisper Room. Check your connection and try again."],
    ["end", "Couldn't end the chat. Check your connection and try again."],
  ] as const)("blames the connection only when nothing better is known (%s)", (attempt, text) => {
    expect(FailureMessage.of(new Error("timeout"), attempt)).toBe(text);
    expect(FailureMessage.of(refusal("BAD_REQUEST"), attempt)).toBe(text);
  });
});
