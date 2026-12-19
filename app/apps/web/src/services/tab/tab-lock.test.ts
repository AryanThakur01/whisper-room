import { describe, expect, it } from "vitest";
import { TabLock } from "./tab-lock";

/** A minimal stand-in for navigator.locks: one holder per name, held until released. */
class FakeLocks {
  private readonly held = new Set<string>();

  request(
    name: string,
    _options: { ifAvailable: true },
    callback: (lock: object | null) => Promise<void>,
  ) {
    if (this.held.has(name)) return callback(null);
    this.held.add(name);
    return callback({ name });
  }
}

describe("TabLock", () => {
  it("lets the first tab run the app", async () => {
    expect(await TabLock.claim(new FakeLocks())).toBe(true);
  });

  it("turns away a second tab while the first holds the lock", async () => {
    const locks = new FakeLocks();
    await TabLock.claim(locks);
    expect(await TabLock.claim(locks)).toBe(false);
  });

  it("lets the app run in a browser without Web Locks", async () => {
    expect(await TabLock.claim(undefined)).toBe(true);
  });
});
