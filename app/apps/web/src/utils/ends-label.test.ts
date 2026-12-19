import { describe, expect, it } from "vitest";
import { endsLabel } from "./ends-label";

/** A local time on 19 December 2026, plus `days`, so the test holds in any time zone. */
const at = (hours: number, minutes: number, days = 0) =>
  new Date(2026, 11, 19 + days, hours, minutes).getTime();

describe("endsLabel", () => {
  it("says today or tomorrow with the time", () => {
    expect(endsLabel(at(20, 34), at(9, 0), "en-US")).toMatch(/^Ends today, 8:34\sPM$/);
    expect(endsLabel(at(8, 34, 1), at(20, 0), "en-US")).toMatch(/^Ends tomorrow, 8:34\sAM$/);
  });
});
