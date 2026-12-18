import { describe, expect, it } from "vitest";
import { Lifetimes } from "./lifetimes";

const lifetimes = new Lifetimes({ optionsHours: [1, 6, 12, 24], defaultHours: 24, maxHours: 24 });

describe("Lifetimes", () => {
  it.each([1, 6, 12, 24])("allows the offered %i hours", (hours) => {
    expect(lifetimes.isAllowed(hours)).toBe(true);
  });

  it.each([5, 48])("refuses %i hours, which isn't offered", (hours) => {
    expect(lifetimes.isAllowed(hours)).toBe(false);
  });

  it("describes itself for GET /api/config", () => {
    expect(lifetimes.toRelayConfig()).toEqual({
      lifetimeOptionsHours: [1, 6, 12, 24],
      defaultLifetimeHours: 24,
      maxLifetimeHours: 24,
    });
  });
});
