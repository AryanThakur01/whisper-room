import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Guest } from "@/services/chat/host-inbox";
import type { HostedChat } from "@/services/chat/start-chat";
import { HomePage } from "@/pages/home/home-page";

const LINK = "https://whisperroom.app/r/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";
const CHAT = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", link: LINK } as HostedChat;

/** Stands in for the host's inbox; the test announces the guest by hand. */
class FakeInbox {
  watched: HostedChat | null = null;
  private onGuest: ((guest: Guest) => void) | null = null;

  watch(chat: HostedChat, onGuest: (guest: Guest) => void) {
    this.watched = chat;
    this.onGuest = onGuest;
    return () => (this.onGuest = null);
  }

  guestArrives(guest: Guest) {
    act(() => this.onGuest?.(guest));
  }
}

function renderHome(run: () => Promise<HostedChat>, inbox = new FakeInbox(), openChat = vi.fn()) {
  render(<HomePage startChat={{ run }} hostInbox={inbox} openChat={openChat} />);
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

  it("watches for the guest once the chat exists, and opens the chat when they join", async () => {
    const inbox = new FakeInbox();
    const openChat = vi.fn();
    await userEvent.click(renderHome(async () => CHAT, inbox, openChat));
    await screen.findByRole("heading", { name: "Your chat is ready" });
    expect(inbox.watched).toBe(CHAT);
    inbox.guestArrives({ name: "Guest" });
    expect(openChat).toHaveBeenCalledWith(CHAT.chatId);
  });
});
