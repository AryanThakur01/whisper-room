import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RelayConfig } from "@whisper-room/protocol";
import { NameMemory } from "@/services/profile/name-memory";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { NewChatDialog } from "./new-chat-dialog";

const CONFIG: RelayConfig = {
  lifetimeOptionsHours: [1, 6, 12, 24],
  defaultLifetimeHours: 12,
  maxLifetimeHours: 24,
};

beforeEach(() => localStorage.clear());

function renderDialog(
  run = vi.fn(async (_hours: number, _name: string) => ({ chatId: "c1", expiresAt: 1, link: "x" })),
) {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    startChat: { run },
    relayConfig: { load: async () => CONFIG },
    nameMemory: new NameMemory(localStorage),
    openChat: vi.fn(),
  };
  render(<NewChatDialog {...props} />);
  return { ...props, run };
}

describe("NewChatDialog", () => {
  it("asks for a name and a length, with the relay's default chosen", async () => {
    renderDialog();
    expect(screen.getByRole("dialog", { name: "New chat" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Your name" })).toBeInTheDocument();
    expect(await screen.findByRole("radio", { name: "12 h" })).toBeChecked();
  });

  it("fills in a remembered name", () => {
    new NameMemory(localStorage).remember("Aryan");
    renderDialog();
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("Aryan");
  });

  it("starts the chat, opens it and closes", async () => {
    const { run, openChat, onOpenChange } = renderDialog();
    await screen.findByRole("radio", { name: "12 h" });
    await userEvent.type(screen.getByRole("textbox", { name: "Your name" }), "Bob");
    await userEvent.click(screen.getByRole("radio", { name: "6 h" }));
    await userEvent.click(screen.getByRole("button", { name: "Start a chat" }));
    expect(run).toHaveBeenCalledWith(6, "Bob");
    await vi.waitFor(() => expect(openChat).toHaveBeenCalledWith("c1"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("stays open with the reason when the chat couldn't be started", async () => {
    const limited = new RelayRequestError({ code: "RATE_LIMITED", message: "" });
    const { onOpenChange } = renderDialog(vi.fn(() => Promise.reject(limited)));
    await userEvent.click(screen.getByRole("button", { name: "Start a chat" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wait a minute");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
