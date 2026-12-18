import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import { ChatSessions, type ChatSession } from "@/services/chat/chat-sessions";
import { ChatPage } from "./chat-page";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

function storeWith(session: Partial<ChatSession> = {}) {
  const sessions = new ChatSessions();
  const base = { chatId: CHAT_ID, role: "host" as const, token: "t", expiresAt: 1, peer: null };
  sessions.save({ ...base, messages: [], channel: {} as ChatChannel, ...session });
  return sessions;
}

function renderChat(sessions: ChatSessions, onSend = vi.fn()) {
  render(<ChatPage chatId={CHAT_ID} sessions={sessions} onSend={onSend} />);
  return { onSend };
}

describe("ChatPage", () => {
  it("shows who the chat is with and that it is secured", () => {
    renderChat(storeWith({ peer: { name: "Guest" } }));
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
    const notice = "Chat secured. Only the two of you can read these.";
    expect(screen.getByText(notice)).toBeInTheDocument();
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

  it("explains when this tab doesn't hold the chat, and offers a new one", () => {
    renderChat(new ChatSessions());
    const title = "This chat isn't open here";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your own chat" })).toHaveAttribute("href", "/");
  });
});
