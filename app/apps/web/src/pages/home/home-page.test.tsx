import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RelayConfig } from "@whisper-room/protocol";
import type { HostedChat } from "@/services/chat/start-chat";
import { NameMemory } from "@/services/profile/name-memory";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { HomePage } from "@/pages/home/home-page";

const LINK = "https://whisperroom.app/chats/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";
const CHAT = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", link: LINK } as HostedChat;
const CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 12,
  maxLifetimeHours: 24,
};

function renderHome(
  run: (lifetimeHours: number, name: string) => Promise<HostedChat>,
  openChat = vi.fn(),
  loadConfig: () => Promise<RelayConfig> = async () => CONFIG,
) {
  const relayConfig = { load: loadConfig };
  const nameMemory = new NameMemory(localStorage);
  const props = { startChat: { run }, openChat, relayConfig, nameMemory };
  render(<HomePage {...props} />);
  return screen.getByRole("button", { name: "Start a chat" });
}

describe("HomePage", () => {
  it("invites the person to start a chat", () => {
    renderHome(vi.fn());
    expect(
      screen.getByRole("heading", { level: 1, name: "Private chats that end on your terms." }),
    ).toBeInTheDocument();
  });

  it("opens the new chat's page once it is created", async () => {
    const openChat = vi.fn();
    await userEvent.click(renderHome(async () => CHAT, openChat));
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
    const button = renderHome(run, vi.fn(), offline);
    expect(await screen.findByRole("radio", { name: "24 h" })).toBeChecked();
    await userEvent.click(button);
    expect(run).toHaveBeenCalledWith(24, "");
  });
});

describe("HomePage by keyboard", () => {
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

  it("explains the protocol and links to the code and its author", () => {
    renderHome(vi.fn());
    expect(screen.getByRole("heading", { name: "Three steps, no sign-up." })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /same protocol as Signal/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View on GitHub/ })).toHaveAttribute(
      "href",
      "https://github.com/AryanThakur01/whisper-room",
    );
    expect(screen.getByRole("link", { name: /Built by Aryan Thakur/ })).toHaveAttribute(
      "href",
      "https://www.aryanthakur.dev",
    );
  });
});
