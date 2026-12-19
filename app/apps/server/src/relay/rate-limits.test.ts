import { describe, expect, it } from "vitest";
import { ConnectionLimits, TokenBucket } from "./rate-limits";

/** A clock the test moves by hand. */
function fakeClock(start = 0) {
  let now = start;
  return { now: () => now, advance: (ms: number) => (now += ms) };
}

const takeTimes = (take: () => boolean, times: number) =>
  Array.from({ length: times }, take).filter(Boolean).length;

describe("TokenBucket", () => {
  it("allows a burst up to its size, then refuses", () => {
    const clock = fakeClock();
    const bucket = new TokenBucket({ burst: 3, perSecond: 1 }, clock.now);
    expect(takeTimes(() => bucket.take(), 5)).toBe(3);
  });

  it("refills at its rate, never above the burst size", () => {
    const clock = fakeClock();
    const bucket = new TokenBucket({ burst: 3, perSecond: 2 }, clock.now);
    takeTimes(() => bucket.take(), 3);
    clock.advance(500);
    expect(takeTimes(() => bucket.take(), 3)).toBe(1);
    clock.advance(60_000);
    expect(takeTimes(() => bucket.take(), 10)).toBe(3);
  });
});

describe("ConnectionLimits (API spec section 7)", () => {
  it("allows 5 creates a minute", () => {
    const clock = fakeClock();
    const limits = new ConnectionLimits(clock.now);
    expect(takeTimes(() => limits.allow("create"), 10)).toBe(5);
    clock.advance(12_000);
    expect(limits.allow("create")).toBe(true);
  });

  it("shares 20 a minute between get_bundle, join, resume and leave", () => {
    const limits = new ConnectionLimits(fakeClock().now);
    takeTimes(() => limits.allow("join"), 10);
    takeTimes(() => limits.allow("resume"), 10);
    expect(limits.allow("get_bundle")).toBe(false);
    expect(limits.allow("leave")).toBe(false);
  });

  it("allows send in bursts of 20, refilling 10 a second", () => {
    const clock = fakeClock();
    const limits = new ConnectionLimits(clock.now);
    expect(takeTimes(() => limits.allow("send"), 30)).toBe(20);
    clock.advance(1000);
    expect(takeTimes(() => limits.allow("send"), 30)).toBe(10);
  });

  it("keeps each event's allowance separate from the others", () => {
    const limits = new ConnectionLimits(fakeClock().now);
    takeTimes(() => limits.allow("send"), 30);
    expect(limits.allow("create")).toBe(true);
  });

  it("caps all events together, counting unknown ones", () => {
    const limits = new ConnectionLimits(fakeClock().now);
    expect(takeTimes(() => limits.allowAny(), 200)).toBe(ConnectionLimits.ANY_BURST);
  });
});
