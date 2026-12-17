import { describe, expect, it, vi } from "vitest";
import type { CreateRequest, CreateResult, GetBundleResult, Result } from "@whisper-room/protocol";
import { RelayClient, type RelaySocket } from "@/services/relay/relay-client";
import { RelayRequestError } from "@/services/relay/relay-request-error";

const REQUEST = { lifetimeHours: 24, token: "t" } as CreateRequest;
const CREATED = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", expiresAt: 1_765_800_000_000 };

function clientAnswering(result: Result<CreateResult>) {
  const emitWithAck = vi.fn(async () => result);
  const client = new RelayClient({ emitWithAck } as unknown as RelaySocket);
  return { client, emitWithAck };
}

describe("RelayClient.createChat", () => {
  it("emits create with the request and returns the result", async () => {
    const { client, emitWithAck } = clientAnswering({ ok: true, ...CREATED });
    expect(await client.createChat(REQUEST)).toMatchObject(CREATED);
    expect(emitWithAck).toHaveBeenCalledWith("create", REQUEST);
  });

  it("throws the relay's refusal with its code", async () => {
    const error = { code: "LIFETIME_NOT_ALLOWED", message: "Lifetime must be 24 hours" } as const;
    const { client } = clientAnswering({ ok: false, error });
    const refusal = await client.createChat(REQUEST).catch((thrown: unknown) => thrown);
    expect(refusal).toBeInstanceOf(RelayRequestError);
    expect(refusal).toMatchObject({
      code: "LIFETIME_NOT_ALLOWED",
      message: "Lifetime must be 24 hours",
    });
  });
});

describe("RelayClient.getBundle", () => {
  it("emits get_bundle with the chat id and returns the bundle", async () => {
    const found = { bundle: { identityKey: "k" }, expiresAt: 1 } as GetBundleResult;
    const emitWithAck = vi.fn(async () => ({ ok: true as const, ...found }));
    const client = new RelayClient({ emitWithAck } as unknown as RelaySocket);
    expect(await client.getBundle({ chatId: "c" })).toMatchObject(found);
    expect(emitWithAck).toHaveBeenCalledWith("get_bundle", { chatId: "c" });
  });
});
