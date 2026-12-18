import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ChatChannel } from "@/services/chat/chat-channel";
import { ChatSessions } from "@/services/chat/chat-sessions";
import type { RelayConfig } from "@whisper-room/protocol";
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

const CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 12,
  maxLifetimeHours: 24,
};

function renderHome(
  run: (lifetimeHours: number) => Promise<HostedChat>,
  sessions = storeWithChat(),
  openChat = vi.fn(),
  loadConfig: () => Promise<RelayConfig> = async () => CONFIG,
) {
  const props = { startChat: { run }, sessions, openChat, relayConfig: { load: loadConfig } };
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
    expect(run).toHaveBeenCalledWith(6);
  });

  it("still starts a 24 hour chat when the options can't be loaded", async () => {
    const run = vi.fn(async () => CHAT);
    const offline = () => Promise.reject(new Error("offline"));
    const button = renderHome(run, storeWithChat(), vi.fn(), offline);
    expect(await screen.findByRole("radio", { name: "24 h" })).toBeChecked();
    await userEvent.click(button);
    expect(run).toHaveBeenCalledWith(24);
  });
});
