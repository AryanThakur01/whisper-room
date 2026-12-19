import { describe, expect, it } from "vitest";
import { DisplayName } from "./display-name";

describe("DisplayName.clean", () => {
  it("trims and joins runs of spaces", () => {
    expect(DisplayName.clean("  Alice   Smith ")).toBe("Alice Smith");
  });

  it("removes control characters, such as newlines a name could smuggle in", () => {
    expect(DisplayName.clean("Al\nice\u0000‮")).toBe("Al ice");
  });

  it("keeps at most 32 visible characters, counting an emoji as one", () => {
    expect(DisplayName.clean("a".repeat(40))).toHaveLength(32);
    const family = "👨‍👩‍👧";
    expect(DisplayName.clean(family.repeat(40))).toBe(family.repeat(32));
  });

  it("keeps names in any script", () => {
    expect(DisplayName.clean("आर्यन")).toBe("आर्यन");
  });

  it("refuses anything that isn't text", () => {
    expect(DisplayName.clean(42 as unknown as string)).toBe("");
  });
});

describe("DisplayName.show", () => {
  it("shows the name, or Guest when there is none", () => {
    expect(DisplayName.show("Alice")).toBe("Alice");
    expect(DisplayName.show("   ")).toBe("Guest");
    expect(DisplayName.show(undefined)).toBe("Guest");
  });
});
