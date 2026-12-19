import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Presence } from "@whisper-room/protocol";
import { RelayHarness, type TestClient } from "../../testing/relay-harness";
import { Requests } from "../../testing/requests";
import { TestDatabase } from "../../testing/test-database";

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

/** Every presence push a client receives, in order. */
function presenceOf(client: TestClient): Presence[] {
  const heard: Presence[] = [];
  client.on("presence", (event) => heard.push(event));
  return heard;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 150));

/** Alice hosts, Bob joins; returns both connections, the chat and each one's token. */
async function chatWithBoth() {
  const { client: alice } = await relay.connect();
  const create = Requests.create();
  const created = await alice.emitWithAck("create", create);
  if (!created.ok) throw new Error(created.error.message);
  const { client: bob } = await relay.connect();
  const bobToken = Requests.token();
  const join = { chatId: created.chatId, token: bobToken, envelope: Requests.firstEnvelope() };
  alice.on("deliver", (_delivery, confirm) => confirm());
  await bob.emitWithAck("join", join);
  return { alice, bob, chatId: created.chatId, aliceToken: create.token, bobToken };
}

describe("presence", () => {
  it("tells the host the guest is online when the guest joins", async () => {
    const { client: alice } = await relay.connect();
    const heard = presenceOf(alice);
    const created = await alice.emitWithAck("create", Requests.create());
    if (!created.ok) throw new Error(created.error.message);
    const { client: bob } = await relay.connect();
    const join = {
      chatId: created.chatId,
      token: Requests.token(),
      envelope: Requests.firstEnvelope(),
    };
    await bob.emitWithAck("join", join);
    await settle();
    expect(heard).toEqual([{ chatId: created.chatId, peer: "online" }]);
  });

  it("tells the other person when a connection closes, either way round", async () => {
    const { alice, bob, chatId } = await chatWithBoth();
    const heardByAlice = presenceOf(alice);
    bob.disconnect();
    await settle();
    expect(heardByAlice).toEqual([{ chatId, peer: "offline" }]);
  });

  it("tells the guest when the host goes offline", async () => {
    const { alice, bob, chatId } = await chatWithBoth();
    const heardByBob = presenceOf(bob);
    alice.disconnect();
    await settle();
    expect(heardByBob).toEqual([{ chatId, peer: "offline" }]);
  });

  it("says online again when the person resumes on a new connection", async () => {
    const { alice, bob, chatId, bobToken } = await chatWithBoth();
    bob.disconnect();
    await settle();
    const heardByAlice = presenceOf(alice);
    const { client: bobAgain } = await relay.connect();
    await bobAgain.emitWithAck("resume", { chatId, token: bobToken });
    await settle();
    expect(heardByAlice).toEqual([{ chatId, peer: "online" }]);
  });

  it("stays quiet when an old connection closes after the same seat already resumed", async () => {
    const { alice, bob, chatId, bobToken } = await chatWithBoth();
    const { client: bobAgain } = await relay.connect();
    await bobAgain.emitWithAck("resume", { chatId, token: bobToken });
    await settle();
    const heardByAlice = presenceOf(alice);
    bob.disconnect();
    await settle();
    expect(heardByAlice).toEqual([]);
  });

  it("reports offline in every chat a closing connection held", async () => {
    const first = await chatWithBoth();
    const { client: host2 } = await relay.connect();
    const created = await host2.emitWithAck("create", Requests.create());
    if (!created.ok) throw new Error(created.error.message);
    host2.on("deliver", (_d, confirm) => confirm());
    const join = {
      chatId: created.chatId,
      token: Requests.token(),
      envelope: Requests.firstEnvelope(),
    };
    await first.bob.emitWithAck("join", join);
    await settle();
    const heardByAlice = presenceOf(first.alice);
    const heardByHost2 = presenceOf(host2);
    first.bob.disconnect();
    await settle();
    expect(heardByAlice).toEqual([{ chatId: first.chatId, peer: "offline" }]);
    expect(heardByHost2).toEqual([{ chatId: created.chatId, peer: "offline" }]);
  });
});
