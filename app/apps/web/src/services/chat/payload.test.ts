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
});
