import { describe, expect, it } from "vitest";
import { Bytes, Chain, RatchetKdf } from "../../src";

describe("Chain", () => {
  it("hands out one message key per step and counts them", () => {
    const startKey = Bytes.random(32);
    const chain = new Chain(startKey);
    const expected = RatchetKdf.chainStep(startKey).messageKey;

    expect(chain.nextMessageKey()).toEqual(expected);
    expect(chain.length).toBe(1);
    expect(Bytes.equal(chain.nextMessageKey(), expected)).toBe(false);
    expect(chain.length).toBe(2);
  });

  it("clones into an independent copy", () => {
    const chain = new Chain(Bytes.random(32));
    const copy = chain.clone();
    copy.nextMessageKey();

    expect(chain.length).toBe(0);
    expect(copy.length).toBe(1);
  });
});
