import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import { ChatSessions, type ChatMessage } from "@/services/chat/chat-sessions";
import { ChatSidebar } from "./chat-sidebar";

const NOW = 1_765_800_000_000;
const HOUR = 60 * 60 * 1000;
const clock = { now: () => NOW };

type Stored = {
  chatId: string;
  role: "host" | "guest";
  peer?: string;
  hoursLeft?: number;
  messages?: ChatMessage[];
};

/** A real session store holding the given chats, each started six hours ago. */
function storeWith(...chats: Stored[]) {
  const sessions = new ChatSessions();
  for (const { chatId, role, peer, hoursLeft = 2, messages = [] } of chats) {
    const times = { startedAt: NOW - 6 * HOUR, expiresAt: NOW + hoursLeft * HOUR };
    const known = peer === undefined ? null : { name: peer };
    const session = { chatId, role, token: "t", ...times, peer: known, messages };
    sessions.save({ ...session, channel: {} as ChatChannel });
  }
  return sessions;
}

function renderSidebar(sessions = storeWith(), activeChatId?: string) {
  const props = {
    sessions,
    clock,
    openChat: vi.fn(),
    endChat: { run: vi.fn(async (_chatId: string) => {}) },
    onNewChat: vi.fn(),
    ...(activeChatId ? { activeChatId } : {}),
  };
  render(<ChatSidebar {...props} />);
  return props;
}

const rows = () => within(screen.getByRole("list", { name: "Chats" })).queryAllByRole("listitem");
const said = (body: string): ChatMessage => ({
  id: body,
  body,
  ts: NOW,
  from: "them",
  status: "received",
});

describe("ChatSidebar", () => {
  it("shows every chat, soonest to end first", () => {
    renderSidebar(
      storeWith(
        { chatId: "later", role: "guest", peer: "Later", hoursLeft: 5 },
        { chatId: "sooner", role: "host", peer: "Sooner", hoursLeft: 1 },
      ),
    );
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Sooner"),
      expect.stringContaining("Later"),
    ]);
  });

  it("shows who it's with, the last message, presence and the time left", () => {
    const messages = [said("see you at six")];
    renderSidebar(storeWith({ chatId: "c1", role: "guest", peer: "Maya", hoursLeft: 3, messages }));
    const row = rows()[0]!;
    expect(row).toHaveTextContent("Maya");
    expect(row).toHaveTextContent("see you at six");
    expect(row).toHaveTextContent("3 h left");
    expect(within(row).getByText("Offline", { exact: false })).toBeInTheDocument();
  });

  it("shows a chat nobody has joined yet as waiting, named by when it started", () => {
    renderSidebar(storeWith({ chatId: "c1", role: "host" }));
    const row = rows()[0]!;
    expect(row).toHaveTextContent(/Started /);
    expect(row).toHaveTextContent("Waiting");
  });

  it("filters to the chats you started or joined", async () => {
    renderSidebar(
      storeWith(
        { chatId: "a", role: "host", peer: "Ann" },
        { chatId: "b", role: "guest", peer: "Bo" },
      ),
    );
    await userEvent.click(screen.getByRole("radio", { name: "Joined" }));
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Bo");
    await userEvent.click(screen.getByRole("radio", { name: "Started" }));
    expect(rows()[0]).toHaveTextContent("Ann");
  });

  it("searches names and messages, and says when nothing matches", async () => {
    renderSidebar(
      storeWith(
        { chatId: "a", role: "guest", peer: "Ann", messages: [said("lunch?")] },
        { chatId: "b", role: "guest", peer: "Bo" },
      ),
    );
    const search = screen.getByRole("searchbox", { name: "Search chats" });
    await userEvent.type(search, "LUNCH");
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent("Ann");
    await userEvent.clear(search);
    await userEvent.type(search, "zebra");
    expect(rows()).toHaveLength(0);
    expect(screen.getByText(/No chats match/)).toBeInTheDocument();
  });

  it("opens a chat from its row, and marks the open one", async () => {
    const { openChat } = renderSidebar(
      storeWith({ chatId: "c1", role: "guest", peer: "Maya" }),
      "c1",
    );
    const link = screen.getByRole("link", { name: /Maya/ });
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveAttribute("href", "/chats/c1");
    await userEvent.click(link);
    expect(openChat).toHaveBeenCalledWith("c1");
  });

  it("ends a chat from its ⋮ menu, after confirming", async () => {
    const { endChat } = renderSidebar(storeWith({ chatId: "c1", role: "guest", peer: "Maya" }));
    await userEvent.click(screen.getByRole("button", { name: "Options for Maya" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /End chat/ }));
    await userEvent.click(screen.getByRole("button", { name: "End for both of us" }));
    expect(endChat.run).toHaveBeenCalledWith("c1");
  });

  it("updates live: a guest arriving, coming online, the chat ending", () => {
    const sessions = storeWith({ chatId: "c1", role: "host" });
    renderSidebar(sessions);
    act(() => sessions.setPeer("c1", { name: "Maya" }));
    act(() => sessions.setPeerOnline("c1", true));
    expect(rows()[0]).toHaveTextContent("Maya");
    expect(within(rows()[0]!).getByText("Online", { exact: false })).toBeInTheDocument();
    act(() => sessions.end("c1", "expired"));
    expect(screen.getByText("No chats yet")).toBeInTheDocument();
  });

  it("drops a chat whose time is up", () => {
    const sessions = storeWith({ chatId: "c1", role: "guest", peer: "Maya", hoursLeft: -1 });
    renderSidebar(sessions);
    expect(sessions.all()).toEqual([]);
  });

  it("invites a first chat when there are none, and starts one", async () => {
    const { onNewChat } = renderSidebar(new ChatSessions());
    expect(screen.getByText("No chats yet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create chat" }));
    expect(onNewChat).toHaveBeenCalled();
  });
});
