import { describe, expect, it } from "vitest";
import { Bytes, SkippedKeys } from "../../src";

const ratchetKey = Bytes.random(32);
const messageKey = Bytes.random(32);

describe("SkippedKeys", () => {
  it("returns a stored key once, then forgets it", () => {
    const store = new SkippedKeys();
    store.add(ratchetKey, 3, messageKey);

    expect(store.take(ratchetKey, 3)).toEqual(messageKey);
    expect(store.take(ratchetKey, 3)).toBeNull();
  });

  it("keeps keys from different ratchet keys apart", () => {
    const store = new SkippedKeys();
    store.add(ratchetKey, 0, messageKey);

    expect(store.take(Bytes.random(32), 0)).toBeNull();
  });

  it("drops the oldest key when full", () => {
    const store = new SkippedKeys();
    const capacity = SkippedKeys.MAX_KEYS;
    for (let index = 0; index <= capacity; index++) store.add(ratchetKey, index, messageKey);

    expect(store.size).toBe(capacity);
    expect(store.take(ratchetKey, 0)).toBeNull();
    expect(store.take(ratchetKey, capacity)).toEqual(messageKey);
  });

  it("clones into an independent copy", () => {
    const store = new SkippedKeys();
    store.add(ratchetKey, 0, messageKey);
    const copy = store.clone();
    copy.take(ratchetKey, 0);

    expect(store.size).toBe(1);
    expect(copy.size).toBe(0);
  });
});
