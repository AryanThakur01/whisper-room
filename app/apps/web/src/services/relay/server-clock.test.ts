import { describe, expect, it } from "vitest";
import { ServerClock } from "./server-clock";

describe("ServerClock", () => {
  it("uses this device's clock until the relay's time is known", () => {
    const clock = new ServerClock(() => 1_000);
    expect(clock.now()).toBe(1_000);
  });

  it("follows the relay's clock once synced, even when this device's clock is wrong", () => {
    let deviceTime = 1_000;
    const clock = new ServerClock(() => deviceTime);
    clock.sync(61_000);
    expect(clock.now()).toBe(61_000);
    deviceTime = 2_000;
    expect(clock.now()).toBe(62_000);
  });
});
