import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import { ChatSessions } from "@/services/chat/chat-sessions";
import type { HostedChat } from "@/services/chat/start-chat";
import { HomePage } from "@/pages/home/home-page";

const LINK = "https://whisperroom.app/r/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";
const CHAT = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", link: LINK } as HostedChat;

/** A real session store holding the chat StartChat would have saved, with no guest yet. */
function storeWithChat() {
  const sessions = new ChatSessions();
  const session = { role: "host" as const, chatId: CHAT.chatId, token: "t", expiresAt: 1 };
  sessions.save({ ...session, peer: null, messages: [], channel: {} as ChatChannel });
  return sessions;
}

function renderHome(
  run: () => Promise<HostedChat>,
  sessions = storeWithChat(),
  openChat = vi.fn(),
) {
  render(<HomePage startChat={{ run }} sessions={sessions} openChat={openChat} />);
  return screen.getByRole("button", { name: "Start a chat" });
}

describe("HomePage", () => {
  it("invites the person to start a chat", () => {
    renderHome(vi.fn());
    expect(
      screen.getByRole("heading", { level: 1, name: "Private chat from a link." }),
    ).toBeInTheDocument();
  });

  it("shows the share link once the chat is created", async () => {
    await userEvent.click(renderHome(async () => CHAT));
    expect(await screen.findByRole("heading", { name: "Your chat is ready" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Share link" })).toHaveValue(LINK);
    expect(screen.getByRole("status")).toHaveTextContent("Waiting for the other person to join");
  });

  it("disables the button while the chat is being created", async () => {
    const button = renderHome(() => new Promise(() => {}));
    await userEvent.click(button);
    expect(button).toBeDisabled();
  });

  it("says so when the chat could not be created", async () => {
    await userEvent.click(renderHome(async () => Promise.reject(new Error("offline"))));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't start a chat");
    expect(screen.getByRole("button", { name: "Start a chat" })).toBeEnabled();
  });

  it("opens the chat as soon as the guest is known", async () => {
    const sessions = storeWithChat();
    const openChat = vi.fn();
    await userEvent.click(renderHome(async () => CHAT, sessions, openChat));
    await screen.findByRole("heading", { name: "Your chat is ready" });
    expect(openChat).not.toHaveBeenCalled();
    act(() => sessions.setPeer(CHAT.chatId, { name: "Guest" }));
    expect(openChat).toHaveBeenCalledWith(CHAT.chatId);
  });
});
