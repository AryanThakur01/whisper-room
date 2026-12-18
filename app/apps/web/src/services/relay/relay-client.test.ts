import { describe, expect, it, vi } from "vitest";
import type {
  CreateRequest,
  CreateResult,
  Delivery,
  GetBundleResult,
  JoinRequest,
  Result,
  SendRequest,
} from "@whisper-room/protocol";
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

describe("RelayClient.join", () => {
  it("emits join and returns the result", async () => {
    const joined = { expiresAt: 1, peerOnline: false };
    const emitWithAck = vi.fn(async () => ({ ok: true as const, ...joined }));
    const client = new RelayClient({ emitWithAck } as unknown as RelaySocket);
    const request = { chatId: "c", token: "t", envelope: {} } as JoinRequest;
    expect(await client.join(request)).toMatchObject(joined);
    expect(emitWithAck).toHaveBeenCalledWith("join", request);
  });
});

describe("RelayClient.onDeliver", () => {
  const delivery = { chatId: "c", msgId: 1, envelope: {} } as Delivery;

  function clientWithSocket() {
    let handler: ((delivery: Delivery, confirm: () => void) => void) | undefined;
    const socket = {
      on: vi.fn((_event: string, listener: typeof handler) => (handler = listener)),
      off: vi.fn(),
    };
    const client = new RelayClient(socket as unknown as RelaySocket);
    const push = (confirm: () => void) => handler!(delivery, confirm);
    return { client, socket, push };
  }

  it("hands each delivery to the listener, then confirms it", () => {
    const { client, push } = clientWithSocket();
    const listener = vi.fn();
    const confirm = vi.fn();
    client.onDeliver(listener);
    push(confirm);
    expect(listener).toHaveBeenCalledWith(delivery);
    expect(confirm).toHaveBeenCalledOnce();
  });

  it("confirms even when the listener fails, so a bad message isn't delivered again", () => {
    const { client, push } = clientWithSocket();
    const confirm = vi.fn();
    client.onDeliver(() => {
      throw new Error("can't decrypt");
    });
    push(confirm);
    expect(confirm).toHaveBeenCalledOnce();
  });

  it("stops listening when unsubscribed", () => {
    const { client, socket } = clientWithSocket();
    const unsubscribe = client.onDeliver(vi.fn());
    unsubscribe();
    expect(socket.off).toHaveBeenCalledWith("deliver", socket.on.mock.calls[0]![1]);
  });
});

describe("RelayClient.send", () => {
  it("emits send and returns the message id", async () => {
    const emitWithAck = vi.fn(async () => ({ ok: true as const, msgId: 42 }));
    const client = new RelayClient({ emitWithAck } as unknown as RelaySocket);
    const request = { chatId: "c", envelope: {} } as SendRequest;
    expect(await client.send(request)).toMatchObject({ msgId: 42 });
    expect(emitWithAck).toHaveBeenCalledWith("send", request);
  });
});

describe("RelayClient push listeners", () => {
  function clientWithSocket() {
    const handlers = new Map<string, (event: unknown) => void>();
    const socket = {
      on: vi.fn((event: string, handler: (event: unknown) => void) => handlers.set(event, handler)),
      off: vi.fn(),
    };
    const client = new RelayClient(socket as unknown as RelaySocket);
    const push = (event: string, payload: unknown) => handlers.get(event)!(payload);
    return { client, socket, push };
  }

  it("hands every hello to the listener", () => {
    const { client, push } = clientWithSocket();
    const listener = vi.fn();
    client.onHello(listener);
    push("hello", { protocolVersion: 1, serverTime: 5 });
    expect(listener).toHaveBeenCalledWith({ protocolVersion: 1, serverTime: 5 });
  });

  it("hands every expired chat to the listener, and stops when unsubscribed", () => {
    const { client, socket, push } = clientWithSocket();
    const listener = vi.fn();
    const unsubscribe = client.onExpired(listener);
    push("expired", { chatId: "c" });
    expect(listener).toHaveBeenCalledWith({ chatId: "c" });
    unsubscribe();
    expect(socket.off).toHaveBeenCalledWith("expired", listener);
  });
});
