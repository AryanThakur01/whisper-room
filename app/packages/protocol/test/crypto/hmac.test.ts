import { describe, expect, it } from "vitest";
import { Bytes, Hmac } from "../../src";

describe("Hmac", () => {
  it("computes HMAC-SHA256 (RFC 4231 test case 2)", () => {
    const key = Bytes.fromUtf8("Jefe");
    const message = Bytes.fromUtf8("what do ya want for nothing?");
    const expected = "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843";

    expect(Bytes.toHex(Hmac.sha256(key, message))).toBe(expected);
  });

  it("accepts keys longer than the block size (RFC 4231 test case 6)", () => {
    const key = new Uint8Array(131).fill(0xaa);
    const message = Bytes.fromUtf8("Test Using Larger Than Block-Size Key - Hash Key First");
    const expected = "60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54";

    expect(Bytes.toHex(Hmac.sha256(key, message))).toBe(expected);
  });
});
