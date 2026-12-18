// @vitest-environment node
import { describe, expect, it } from "vitest";
import { Payload } from "@/services/chat/payload";

describe("Payload", () => {
  it("round-trips a profile through bytes", () => {
    const profile = { t: "profile", name: "" } as const;
    expect(Payload.decode(Payload.encode(profile))).toEqual(profile);
  });

  it("is JSON on the inside (technical design section 7)", () => {
    const bytes = Payload.encode({ t: "profile", name: "Bob" });
    expect(new TextDecoder().decode(bytes)).toBe('{"t":"profile","name":"Bob"}');
  });

  it("round-trips a text message", () => {
    const text = { t: "text", id: "m1", body: "hi there", ts: 1_765_800_000_000 } as const;
    expect(Payload.decode(Payload.encode(text))).toEqual(text);
  });

  it.each([
    ["an unknown type", { t: "poll" }],
    ["a text without a body", { t: "text", id: "m1", ts: 1 }],
    ["a text with a numeric id", { t: "text", id: 1, body: "hi", ts: 1 }],
    ["a text over 4,000 characters", { t: "text", id: "m1", body: "a".repeat(4001), ts: 1 }],
    ["a profile without a name", { t: "profile" }],
  ])("refuses %s", (_, value) => {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    expect(() => Payload.decode(bytes)).toThrow();
  });
});
