import { describe, expect, it } from "vitest";
import { cn } from "@/utils/cn";

describe("cn", () => {
  it("keeps a text size and a text colour together", () => {
    expect(cn("text-label", "text-ink")).toBe("text-label text-ink");
  });

  it("lets a later token of the same kind win", () => {
    expect(cn("text-label", "text-heading")).toBe("text-heading");
    expect(cn("shadow-raised", "shadow-solid")).toBe("shadow-solid");
    expect(cn("rounded-card", "rounded-tile")).toBe("rounded-tile");
  });

  it("drops falsy values", () => {
    expect(cn("p-4", false, undefined, "m-2")).toBe("p-4 m-2");
  });
});
