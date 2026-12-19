import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import { ChatSessions } from "@/services/chat/chat-sessions";
import type { RelayConfig } from "@whisper-room/protocol";
import type { HostedChat } from "@/services/chat/start-chat";
import { NameMemory } from "@/services/profile/name-memory";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { HomePage } from "@/pages/home/home-page";

const LINK = "https://whisperroom.app/chat/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";
const CHAT = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", link: LINK } as HostedChat;
const NOW = 1_765_800_000_000;
const HOUR = 60 * 60 * 1000;
const clock = { now: () => NOW };

type Stored = { chatId: string; role: "host" | "guest"; peer?: string; hoursLeft?: number };

/** A real session store holding the given chats. */
function storeWith(...chats: Stored[]) {
  const sessions = new ChatSessions();
  for (const { chatId, role, peer, hoursLeft = 2 } of chats) {
    const session = { chatId, role, token: "t", expiresAt: NOW + hoursLeft * HOUR };
    const known = peer === undefined ? null : { name: peer };
    sessions.save({ ...session, peer: known, messages: [], channel: {} as ChatChannel });
  }
  return sessions;
}

const CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 12,
  maxLifetimeHours: 24,
};

function renderHome(
  run: (lifetimeHours: number, name: string) => Promise<HostedChat>,
  sessions = storeWith(),
  openChat = vi.fn(),
  loadConfig: () => Promise<RelayConfig> = async () => CONFIG,
  endChat = { run: vi.fn(async (_chatId: string) => {}) },
) {
  const relayConfig = { load: loadConfig };
  const nameMemory = new NameMemory(localStorage);
  const props = { startChat: { run }, sessions, clock, openChat, relayConfig, endChat, nameMemory };
  render(<HomePage {...props} />);
  return screen.getByRole("button", { name: "Start a chat" });
}

describe("HomePage", () => {
  it("invites the person to start a chat", () => {
    renderHome(vi.fn());
    expect(
      screen.getByRole("heading", { level: 1, name: "Private chat from a link." }),
    ).toBeInTheDocument();
  });

  it("opens the new chat's page once it is created", async () => {
    const openChat = vi.fn();
    await userEvent.click(renderHome(async () => CHAT, storeWith(), openChat));
    await vi.waitFor(() => expect(openChat).toHaveBeenCalledWith(CHAT.chatId));
  });

  it("disables the button while the chat is being created", async () => {
    const button = renderHome(() => new Promise(() => {}));
    await userEvent.click(button);
    expect(button).toBeDisabled();
  });

  it("says to wait, not to check the connection, when the relay rate limits starting", async () => {
    const limited = new RelayRequestError({ code: "RATE_LIMITED", message: "" });
    await userEvent.click(renderHome(async () => Promise.reject(limited)));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wait a minute, then try again.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("connection");
  });

  it("says so when the chat could not be created", async () => {
    await userEvent.click(renderHome(async () => Promise.reject(new Error("offline"))));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't start a chat");
    expect(screen.getByRole("button", { name: "Start a chat" })).toBeEnabled();
  });

  it("starts the chat with the name typed", async () => {
    const run = vi.fn(async () => CHAT);
    const button = renderHome(run);
    await userEvent.type(screen.getByRole("textbox", { name: "Your name" }), "Alice");
    await userEvent.click(button);
    expect(run).toHaveBeenCalledWith(12, "Alice");
  });

  it("offers the relay's lifetimes with its default chosen", async () => {
    renderHome(vi.fn());
    expect(await screen.findByRole("radio", { name: "12 h" })).toBeChecked();
    expect(screen.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
      "1 h",
      "6 h",
      "12 h",
      "24 h",
    ]);
    expect(screen.getByText("Lasts 12 hours · ends for both of you")).toBeInTheDocument();
  });

  it("starts the chat with the lifetime the person picked", async () => {
    const run = vi.fn(async () => CHAT);
    const button = renderHome(run);
    await userEvent.click(await screen.findByRole("radio", { name: "6 h" }));
    expect(screen.getByText("Lasts 6 hours · ends for both of you")).toBeInTheDocument();
    await userEvent.click(button);
    expect(run).toHaveBeenCalledWith(6, "");
  });

  it("still starts a 24 hour chat when the options can't be loaded", async () => {
    const run = vi.fn(async () => CHAT);
    const offline = () => Promise.reject(new Error("offline"));
    const button = renderHome(run, storeWith(), vi.fn(), offline);
    expect(await screen.findByRole("radio", { name: "24 h" })).toBeChecked();
    await userEvent.click(button);
    expect(run).toHaveBeenCalledWith(24, "");
  });
});

describe("HomePage chat lists", () => {
  const list = (name: string) => screen.getByRole("region", { name });

  it("lists chats this browser started and joined, apart", () => {
    const sessions = storeWith(
      { chatId: "started-waiting", role: "host" },
      { chatId: "started-active", role: "host", peer: "Guest" },
      { chatId: "joined", role: "guest", peer: "Guest" },
    );
    renderHome(vi.fn(), sessions);
    expect(within(list("Started by you")).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list("Joined")).getAllByRole("listitem")).toHaveLength(1);
  });

  it("shows whether the other person has joined, and the time left", () => {
    renderHome(vi.fn(), storeWith({ chatId: "c1", role: "host", hoursLeft: 3 }));
    const row = within(list("Started by you")).getByRole("listitem");
    expect(row).toHaveTextContent("Started earlier");
    expect(row).toHaveTextContent("Waiting");
    expect(row).toHaveTextContent("Ends in 3 h 0 m");
  });

  it("shows a joined chat's host as online or offline, never waiting", () => {
    renderHome(vi.fn(), storeWith({ chatId: "c1", role: "guest" }));
    const row = within(list("Joined")).getByRole("listitem");
    expect(row).toHaveTextContent("Guest");
    expect(row).toHaveTextContent("Offline");
    expect(row).toHaveTextContent("Ends in 2 h 0 m");
    expect(row).not.toHaveTextContent("Waiting");
  });

  it("names a joined chat by the other person's name", () => {
    renderHome(vi.fn(), storeWith({ chatId: "c1", role: "guest", peer: "Alice" }));
    expect(within(list("Joined")).getByRole("listitem")).toHaveTextContent("Alice");
  });

  it("opens a chat from its row", async () => {
    const openChat = vi.fn();
    renderHome(vi.fn(), storeWith({ chatId: "c1", role: "guest", peer: "Guest" }), openChat);
    await userEvent.click(within(list("Joined")).getByRole("button", { name: /Guest/ }));
    expect(openChat).toHaveBeenCalledWith("c1");
  });

  it("puts the chat ending soonest first", () => {
    const sessions = storeWith(
      { chatId: "later", role: "guest", peer: "Later", hoursLeft: 5 },
      { chatId: "sooner", role: "guest", peer: "Sooner", hoursLeft: 1 },
    );
    renderHome(vi.fn(), sessions);
    const rows = within(list("Joined")).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Sooner");
    expect(rows[1]).toHaveTextContent("Later");
  });

  it("updates when a chat starts, gets its guest or ends", () => {
    const sessions = storeWith({ chatId: "c1", role: "host" });
    renderHome(vi.fn(), sessions);
    act(() => sessions.setPeer("c1", { name: "Guest" }));
    expect(within(list("Started by you")).getByRole("listitem")).toHaveTextContent("Offline");
    act(() => sessions.setPeerOnline("c1", true));
    expect(within(list("Started by you")).getByRole("listitem")).toHaveTextContent("Online");
    act(() => sessions.end("c1", "expired"));
    expect(screen.queryByRole("region", { name: "Started by you" })).not.toBeInTheDocument();
  });

  it("drops a chat whose time is up", () => {
    const sessions = storeWith({ chatId: "c1", role: "guest", peer: "Guest", hoursLeft: -1 });
    renderHome(vi.fn(), sessions);
    expect(sessions.all()).toEqual([]);
    expect(screen.queryByRole("region", { name: "Joined" })).not.toBeInTheDocument();
  });

  it("names a waiting chat by when it started", () => {
    const sessions = storeWith({ chatId: "c1", role: "host" });
    const started = new Date(NOW);
    started.setHours(14, 5);
    sessions.save({ ...sessions.get("c1")!, startedAt: started.getTime() });
    renderHome(vi.fn(), sessions);
    expect(within(list("Started by you")).getByRole("listitem")).toHaveTextContent(
      /Started 2:05\sPM/i,
    );
  });

  it("ends a chat from its row after confirming", async () => {
    const endChat = { run: vi.fn(async (_chatId: string) => {}) };
    const sessions = storeWith({ chatId: "c1", role: "host" });
    renderHome(vi.fn(), sessions, vi.fn(), async () => CONFIG, endChat);
    const row = within(list("Started by you")).getByRole("listitem");
    await userEvent.click(within(row).getByRole("button", { name: "End chat" }));
    await userEvent.click(screen.getByRole("button", { name: "End for both of us" }));
    expect(endChat.run).toHaveBeenCalledWith("c1");
  });

  it("reaches every control in reading order with Tab alone", async () => {
    renderHome(vi.fn());
    await screen.findByRole("radio", { name: "12 h" });
    await userEvent.tab();
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("checkbox", { name: "Remember my name" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("radio", { name: "12 h" })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Start a chat" })).toHaveFocus();
  });
});
