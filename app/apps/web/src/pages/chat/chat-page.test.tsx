import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import type { Invite } from "@/services/chat/share-link";
import { ChatSessions, type ChatSession } from "@/services/chat/chat-sessions";
import { NameMemory } from "@/services/profile/name-memory";
import { ChatPage } from "./chat-page";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

function storeWith(session: Partial<ChatSession> = {}) {
  const sessions = new ChatSessions();
  const expiresAt = NOW + 5 * HOUR + 12 * MINUTE;
  const base = { chatId: CHAT_ID, role: "host" as const, token: "t", expiresAt, peer: null };
  sessions.save({ ...base, messages: [], channel: {} as ChatChannel, ...session });
  return sessions;
}

const NOW = 1_765_800_000_000;
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const LINK = `http://localhost:5173/chats/${CHAT_ID}#Xf3a9Lq0VbM2rT8wYc1eHg`;
const INVITE: Invite = { chatId: CHAT_ID, fingerprint: "Xf3a9Lq0VbM2rT8wYc1eHg" };

type Options = {
  invite?: Invite | null;
  join?: (invite: Invite) => Promise<unknown>;
  end?: (chatId: string) => Promise<void>;
};

function renderChat(sessions: ChatSessions, onSend = vi.fn(), now = NOW, options: Options = {}) {
  const clock = { now: () => now };
  const onHome = vi.fn();
  const endChat = { run: options.end ?? vi.fn(async () => {}) };
  const joinChat = { join: options.join ?? vi.fn(() => new Promise(() => {})) };
  const nameMemory = new NameMemory(localStorage);
  const props = { chatId: CHAT_ID, sessions, clock, onSend, onHome, joinChat, endChat, nameMemory };
  render(<ChatPage {...props} invite={options.invite ?? null} />);
  return { onSend, onHome, joinChat, endChat };
}

describe("ChatPage", () => {
  it("shows who the chat is with and that it is secured", () => {
    renderChat(storeWith({ peer: { name: "Guest" } }));
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
    const notice = "Chat secured. Only the two of you can read these.";
    expect(screen.getByText(notice)).toBeInTheDocument();
  });

  it("shows the other person's name, and Guest when they left it blank", () => {
    const sessions = storeWith({ peer: { name: "Alice" } });
    renderChat(sessions);
    expect(screen.getByRole("heading", { name: "Alice" })).toBeInTheDocument();
    act(() => sessions.setPeer(CHAT_ID, { name: "" }));
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
  });

  it("calls the other person Guest until their name is known", () => {
    renderChat(storeWith({ role: "guest" }));
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
  });

  it("shows the chat's messages", () => {
    const messages = [
      { id: "m1", body: "hi", ts: 1, from: "me" as const, status: "sent" as const },
      { id: "m2", body: "hello", ts: 2, from: "them" as const, status: "received" as const },
    ];
    renderChat(storeWith({ messages }));
    const log = screen.getByRole("log", { name: "Messages" });
    expect(log).toHaveTextContent("hi");
    expect(log).toHaveTextContent("hello");
  });

  it("updates as messages arrive and change status", () => {
    const sessions = storeWith();
    renderChat(sessions);
    const message = {
      id: "m1",
      body: "hi",
      ts: 1,
      from: "me" as const,
      status: "sending" as const,
    };
    act(() => sessions.addMessage(CHAT_ID, message));
    expect(screen.getByText("Sending…")).toBeInTheDocument();
    act(() => sessions.setStatus(CHAT_ID, "m1", "sent"));
    expect(screen.getByText("Sent")).toBeInTheDocument();
  });

  it("sends what is typed", async () => {
    const { onSend } = renderChat(storeWith());
    await userEvent.type(screen.getByRole("textbox", { name: "Message" }), "hi{Enter}");
    expect(onSend).toHaveBeenCalledWith("hi");
  });

  it("explains when this browser doesn't hold the chat and the link has no invite", () => {
    renderChat(new ChatSessions());
    const title = "This chat isn't on this device";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to chats" })).toBeInTheDocument();
  });

  it("shows how long the chat has left", () => {
    renderChat(storeWith());
    // "left" is screen-reader-only text beside a clock icon, so match the whole span.
    const timeLeft = (_: string, el: Element | null) => el?.textContent === "5 h 12 m left";
    expect(screen.getAllByText(timeLeft)[0]).toBeInTheDocument();
    expect(screen.queryByText(/ends in 5 minutes/)).not.toBeInTheDocument();
  });

  it("warns in the last five minutes", () => {
    renderChat(storeWith({ expiresAt: NOW + 4 * MINUTE }));
    const warning = "This chat ends in 5 minutes. Messages will disappear.";
    expect(screen.getByText(warning)).toBeInTheDocument();
  });

  it("ends the chat itself when its time runs out, and says it expired", () => {
    const sessions = storeWith({ expiresAt: NOW - 1 });
    renderChat(sessions);
    expect(sessions.get(CHAT_ID)).toBeUndefined();
    const title = "This chat has expired";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText("Its time ran out, so everything was erased.")).toBeInTheDocument();
  });

  it("shows the expired screen when the relay ends the chat", () => {
    const sessions = storeWith();
    renderChat(sessions);
    act(() => sessions.end(CHAT_ID, "expired"));
    expect(
      screen.getByRole("heading", { level: 1, name: "This chat has expired" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to chats" })).toBeInTheDocument();
  });

  it("shows whether the other person is online", () => {
    const sessions = storeWith({ peer: { name: "Guest" } });
    renderChat(sessions);
    expect(screen.getByText("Offline")).toBeInTheDocument();
    act(() => sessions.setPeerOnline(CHAT_ID, true));
    expect(screen.getByText("Online")).toBeInTheDocument();
  });

  it("opens Verify with the chat's safety code", async () => {
    const code = Array.from({ length: 12 }, (_, i) => String(20000 + i));
    const channel = { safetyCode: () => code } as unknown as ChatChannel;
    renderChat(storeWith({ peer: { name: "Alice" }, channel }));
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByRole("list", { name: "Safety code" })).toHaveTextContent("20000");
  });

  it("takes the person back to all chats", async () => {
    const { onHome } = renderChat(storeWith({ peer: { name: "Guest" } }));
    await userEvent.click(screen.getByRole("button", { name: "All chats" }));
    expect(onHome).toHaveBeenCalled();
  });
});

describe("ChatPage for the host before the guest joins", () => {
  it("shows the link and its QR code while waiting", () => {
    renderChat(storeWith({ link: LINK }));
    expect(screen.getByRole("heading", { name: "Invite one person" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Share link" })).toHaveValue(LINK);
    expect(screen.getByRole("img", { name: "QR code of the share link" })).toBeInTheDocument();
    expect(screen.getByText("Ends in 5 h 12 m")).toBeInTheDocument();
  });

  it("can cancel the chat from the details beside the invite, after confirming", async () => {
    const { endChat } = renderChat(storeWith({ link: LINK }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel this chat" }));
    await userEvent.click(screen.getByRole("button", { name: "End for both of us" }));
    expect(endChat.run).toHaveBeenCalledWith(CHAT_ID);
  });

  it("switches to the conversation as soon as the guest is known", () => {
    const sessions = storeWith({ link: LINK });
    renderChat(sessions);
    act(() => sessions.setPeer(CHAT_ID, { name: "Guest" }));
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /QR code/ })).not.toBeInTheDocument();
  });
});

describe("ChatPage for a guest opening the link", () => {
  it("offers to join when this browser doesn't hold the chat yet", () => {
    renderChat(new ChatSessions(), vi.fn(), NOW, { invite: INVITE });
    const title = "You're invited to a private chat";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });

  it("shows the conversation once joining saves the chat", async () => {
    const sessions = new ChatSessions();
    const join = vi.fn(async () => {
      const base = { chatId: CHAT_ID, role: "guest" as const, token: "t", peer: null };
      const expiresAt = NOW + HOUR;
      sessions.save({ ...base, expiresAt, messages: [], channel: {} as ChatChannel });
    });
    renderChat(sessions, vi.fn(), NOW, { invite: INVITE, join });
    await userEvent.click(screen.getByRole("button", { name: /Join chat/ }));
    expect(await screen.findByRole("textbox", { name: "Message" })).toBeInTheDocument();
  });

  it("goes straight to the chat when this browser already joined it", () => {
    renderChat(storeWith({ role: "guest" }), vi.fn(), NOW, { invite: INVITE });
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
  });

  it("ignores an invite for a different chat", () => {
    const invite = { ...INVITE, chatId: "Zz7Qz2mPaV0bM2rT8wYc1e" };
    renderChat(new ChatSessions(), vi.fn(), NOW, { invite });
    const title = "This chat isn't on this device";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });
});

describe("ChatPage ending", () => {
  const endFor = async () => {
    await userEvent.click(screen.getByRole("button", { name: "More options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /End chat/ }));
    await userEvent.click(screen.getByRole("button", { name: "End for both of us" }));
  };

  it("ends the conversation after confirming, then goes back to all chats", async () => {
    const { endChat, onHome } = renderChat(storeWith({ peer: { name: "Guest" } }));
    await endFor();
    expect(endChat.run).toHaveBeenCalledWith(CHAT_ID);
    await vi.waitFor(() => expect(onHome).toHaveBeenCalled());
  });

  it("lets the host end a chat nobody joined yet", async () => {
    const { endChat } = renderChat(storeWith({ link: LINK }));
    await endFor();
    expect(endChat.run).toHaveBeenCalledWith(CHAT_ID);
  });

  it("stays on the chat when it couldn't be ended", async () => {
    const end = vi.fn(() => Promise.reject(new Error("offline")));
    const { onHome } = renderChat(storeWith({ peer: { name: "Guest" } }), vi.fn(), NOW, { end });
    await endFor();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't end the chat");
    expect(onHome).not.toHaveBeenCalled();
  });

  it.each([
    ["peer-left", "The other person ended this chat"],
    ["ended", "This chat has ended"],
  ] as const)("explains a chat that ended because %s", (reason, title) => {
    const sessions = storeWith({ peer: { name: "Guest" } });
    renderChat(sessions);
    act(() => sessions.end(CHAT_ID, reason));
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to chats" })).toBeInTheDocument();
  });
});

describe("ChatPage notices", () => {
  it("shows a dropped message as a notice, not as a bubble", () => {
    const notice = { id: "n1", body: "A message couldn't be read and was dropped.", ts: 1 };
    const messages = [{ ...notice, from: "system" as const, status: "received" as const }];
    renderChat(storeWith({ peer: { name: "Alice" }, messages }));
    expect(screen.getByRole("note")).toHaveTextContent("couldn't be read");
  });
});

describe("ChatPage by keyboard", () => {
  it("opens Verify with Enter and closes it with Escape, returning focus", async () => {
    const code = Array.from({ length: 12 }, (_, i) => String(30000 + i));
    const channel = { safetyCode: () => code } as unknown as ChatChannel;
    renderChat(storeWith({ peer: { name: "Alice" }, channel }));
    const verify = screen.getByRole("button", { name: "Verify" });
    verify.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Verify this chat" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(verify).toHaveFocus();
  });

  it("keeps focus inside End chat, and Escape keeps the chat", async () => {
    const { endChat } = renderChat(storeWith({ peer: { name: "Alice" } }));
    screen.getByRole("button", { name: "End chat for both" }).focus();
    await userEvent.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name: "End this chat?" });
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await userEvent.keyboard("{Escape}");
    expect(endChat.run).not.toHaveBeenCalled();
  });

  it("goes back to the chats when you end the open chat yourself, wherever you ended it", () => {
    const sessions = storeWith({ peer: { name: "Guest" } });
    const { onHome } = renderChat(sessions);
    act(() => sessions.end(CHAT_ID, "left"));
    expect(onHome).toHaveBeenCalled();
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("offers a new chat or the list when the other person ended it", async () => {
    const sessions = storeWith({ peer: { name: "Guest" } });
    const { onHome } = renderChat(sessions);
    act(() => sessions.end(CHAT_ID, "peer-left"));
    await userEvent.click(screen.getByRole("button", { name: "Back to chats" }));
    expect(onHome).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "New chat" })).toBeInTheDocument();
  });
});
