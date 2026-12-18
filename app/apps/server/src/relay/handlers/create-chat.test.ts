import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TokenHash } from "../../chats/token-hash";
import { chats, participants } from "../../db/schema";
import { RelayHarness } from "../../../testing/relay-harness";
import { Requests } from "../../../testing/requests";
import { TestDatabase } from "../../../testing/test-database";

const HOUR = 60 * 60 * 1000;
const database = TestDatabase.open();
let relay: RelayHarness;

beforeAll(async () => {
  relay = await RelayHarness.start(database);
});
beforeEach(() => TestDatabase.reset(database));
afterAll(async () => {
  await relay.stop();
  await database.close();
});

const savedChats = () => database.db.select().from(chats);
const savedSeats = () => database.db.select().from(participants);

describe("create", () => {
  it("answers with the saved chat's id and an expiry 24 hours ahead", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", Requests.create());
    if (!result.ok) throw new Error(result.error.message);
    const [chat] = await savedChats();
    expect(result.chatId).toBe(chat?.id);
    expect(result.expiresAt).toBe(chat?.expiresAt?.getTime());
    expect(result.expiresAt - chat!.createdAt.getTime()).toBe(24 * HOUR);
  });

  it("saves the public bundle and seats the host with the token's hash", async () => {
    const { client } = await relay.connect();
    const request = Requests.create();
    await client.emitWithAck("create", request);
    const [chat] = await savedChats();
    expect(chat?.hostBundle).toEqual(request.bundle);
    const seats = await savedSeats();
    expect(seats).toHaveLength(1);
    expect(seats[0]).toMatchObject({ role: "host", tokenHash: TokenHash.of(request.token) });
  });

  it("puts the host's connection in the chat's room", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", Requests.create());
    if (!result.ok) throw new Error(result.error.message);
    expect(await relay.roomMembers(result.chatId)).toEqual([client.id]);
  });

  it("accepts any offered lifetime", async () => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", Requests.create({ lifetimeHours: 6 }));
    if (!result.ok) throw new Error(result.error.message);
    const [chat] = await savedChats();
    expect(result.expiresAt - chat!.createdAt.getTime()).toBe(6 * HOUR);
  });

  it.each([5, 48])("refuses %i hours, which isn't offered, and saves nothing", async (hours) => {
    const { client } = await relay.connect();
    const result = await client.emitWithAck("create", Requests.create({ lifetimeHours: hours }));
    expect(result).toMatchObject({ ok: false, error: { code: "LIFETIME_NOT_ALLOWED" } });
    expect(await savedChats()).toHaveLength(0);
  });
});

describe("create with a bad payload", () => {
  const valid = Requests.create();
  const badPayloads = {
    "an extra field": { ...valid, admin: true },
    "a missing token": { ...valid, token: undefined },
    "a short key": { ...valid, bundle: { ...valid.bundle, identityKey: "abc" } },
    "a fractional lifetime": { ...valid, lifetimeHours: 1.5 },
    "a string instead of an object": "create me a chat",
  };

  it.each(Object.entries(badPayloads))(
    "answers BAD_REQUEST for %s and saves nothing",
    async (_, payload) => {
      const { client } = await relay.connect();
      const result = await client.emitWithAck("create", payload as never);
      expect(result).toMatchObject({ ok: false, error: { code: "BAD_REQUEST" } });
      expect(await savedChats()).toHaveLength(0);
    },
  );

  it("ignores a create sent without a callback", async () => {
    const { client } = await relay.connect();
    const untyped = client as unknown as { emit: (event: string, payload: unknown) => void };
    untyped.emit("create", Requests.create());
    const result = await client.emitWithAck("create", Requests.create());
    expect(result.ok).toBe(true);
  });
});
