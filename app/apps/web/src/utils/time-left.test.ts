import { describe, expect, it } from "vitest";
import { timeLeft } from "./time-left";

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
