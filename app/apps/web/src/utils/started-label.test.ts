import { describe, expect, it } from "vitest";
import { startedLabel } from "./started-label";

/** A local time today (or `daysAgo` before), so the test holds in any time zone. */
const at = (hours: number, minutes: number, daysAgo = 0) => {
  const date = new Date(2026, 11, 19, hours, minutes);
  date.setDate(date.getDate() - daysAgo);
  return date.getTime();
};
const NOW = at(18, 0);

describe("startedLabel", () => {
  it("gives the time for a chat started today", () => {
    expect(startedLabel(at(14, 5), NOW, "en-US")).toMatch(/^Started 2:05\sPM$/);
  });

  it("adds the weekday for a chat started on an earlier day", () => {
    expect(startedLabel(at(23, 30, 1), NOW, "en-US")).toMatch(/^Started Fri 11:30\sPM$/);
  });

  it("says earlier when the start time isn't known", () => {
    expect(startedLabel(undefined, NOW, "en-US")).toBe("Started earlier");
  });
});
