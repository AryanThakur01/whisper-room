import { describe, expect, it } from "vitest";
import { Bytes } from "@whisper-room/protocol";
import { ParticipantToken } from "./participant-token";

describe("ParticipantToken", () => {
  it("is 32 random bytes written as 43 base64url characters", () => {
    const token = ParticipantToken.generate();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Bytes.fromBase64Url(token)).toHaveLength(32);
  });

  it("is different every time", () => {
    const tokens = new Set(Array.from({ length: 100 }, () => ParticipantToken.generate()));
    expect(tokens.size).toBe(100);
  });
});
