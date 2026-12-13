import { describe, expect, it } from "vitest";
import { PROTOCOL_VERSION } from "../src";

describe("protocol", () => {
  it("exposes the wire protocol version", () => {
    expect(PROTOCOL_VERSION).toBe(1);
  });
});
