import { describe, expect, it } from "vitest";
import { timeLeft, timeLeftShort } from "./time-left";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

describe("timeLeft", () => {
  it.each([
    [5 * HOUR + 12 * MINUTE + 30 * SECOND, "5 h 12 m"],
    [HOUR, "1 h 0 m"],
    [4 * MINUTE + 52 * SECOND, "4 m 52 s"],
    [59 * SECOND + 400, "0 m 59 s"],
    [0, "0 m 0 s"],
    [-5 * SECOND, "0 m 0 s"],
  ])("shows %i ms as %s", (ms, text) => {
    expect(timeLeft(ms)).toBe(text);
  });
});

describe("timeLeftShort", () => {
  it("keeps only the largest unit", () => {
    expect(timeLeftShort(18 * 3_600_000 + 20 * 60_000)).toBe("18 h");
    expect(timeLeftShort(52 * 60_000 + 30_000)).toBe("52 m");
    expect(timeLeftShort(20_000)).toBe("under 1 m");
    expect(timeLeftShort(-5)).toBe("under 1 m");
  });
});
