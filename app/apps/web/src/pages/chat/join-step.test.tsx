import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KeyMismatchError } from "@whisper-room/protocol";
import type { Invite } from "@/services/chat/share-link";
import { JoinStep } from "./join-step";
import { NameMemory } from "@/services/profile/name-memory";
import { HomePage } from "@/pages/home/home-page";
import { ChatSessions } from "@/services/chat/chat-sessions";
import { RelayRequestError } from "@/services/relay/relay-request-error";

const INVITE: Invite = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", fingerprint: "Xf3a9Lq0VbM2rT8wYc1eHg" };
const pending = () => new Promise<never>(() => {});

type Join = (invite: Invite, name: string) => Promise<unknown>;

function renderJoin(invite: Invite, join: Join = vi.fn(pending)) {
  render(
    <JoinStep invite={invite} joinChat={{ join }} nameMemory={new NameMemory(localStorage)} />,
  );
  return { join };
}

async function clickJoin() {
  await userEvent.click(screen.getByRole("button", { name: /Join chat/ }));
}

describe("JoinStep", () => {
  it("invites the person to join", () => {
    renderJoin(INVITE);
    const title = "You're invited to a private chat";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Join chat/ })).toBeEnabled();
  });

  it("joins with the name typed", async () => {
    const { join } = renderJoin(INVITE);
    await userEvent.type(screen.getByRole("textbox", { name: "Your name" }), "Bob");
    await clickJoin();
    expect(join).toHaveBeenCalledWith(INVITE, "Bob");
  });

  it("joins with the invite and shows that it is securing the chat", async () => {
    const { join } = renderJoin(INVITE);
    await clickJoin();
    expect(join).toHaveBeenCalledWith(INVITE, "");
    expect(screen.getByRole("heading", { name: "Joining room…" })).toBeInTheDocument();
  });

  it.each([
    [
      "the chat is gone",
      new RelayRequestError({ code: "CHAT_NOT_FOUND", message: "" }),
      "This link has expired",
    ],
    [
      "someone already joined",
      new RelayRequestError({ code: "CHAT_FULL", message: "" }),
      "This chat is full",
    ],
    ["the keys don't match", new KeyMismatchError("x"), "This chat couldn't be secured"],
  ])("says so when %s", async (_, error, title) => {
    renderJoin(
      INVITE,
      vi.fn(() => Promise.reject(error)),
    );
    await clickJoin();
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your own chat" })).toHaveAttribute("href", "/");
  });

  it("says to wait, and offers to try again, when joining is rate limited", async () => {
    const limited = new RelayRequestError({ code: "RATE_LIMITED", message: "" });
    renderJoin(
      INVITE,
      vi.fn(() => Promise.reject(limited)),
    );
    await clickJoin();
    expect(await screen.findByRole("alert")).toHaveTextContent("Wait a minute, then try again.");
    expect(screen.getByRole("button", { name: /Join chat/ })).toBeEnabled();
  });

  it("offers to try again when the relay can't be reached", async () => {
    const join = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockImplementation(pending);
    renderJoin(INVITE, join);
    await clickJoin();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't reach Whisper Room");
    await clickJoin();
    expect(join).toHaveBeenCalledTimes(2);
  });

  it("remembers the guest's name for the main page of the same browser, when ticked", async () => {
    localStorage.clear();
    const { unmount } = render(
      <JoinStep
        invite={INVITE}
        joinChat={{ join: vi.fn(async () => {}) }}
        nameMemory={new NameMemory(localStorage)}
      />,
    );
    await userEvent.type(screen.getByRole("textbox", { name: "Your name" }), "Bob");
    await userEvent.click(screen.getByRole("checkbox", { name: "Remember my name" }));
    await clickJoin();
    unmount();

    const home = {
      startChat: { run: vi.fn() },
      relayConfig: { load: () => new Promise<never>(() => {}) },
      sessions: new ChatSessions(),
      clock: { now: () => 0 },
      openChat: vi.fn(),
      endChat: { run: vi.fn() },
      nameMemory: new NameMemory(localStorage),
    };
    render(<HomePage {...home} />);
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("Bob");
    expect(screen.getByRole("checkbox", { name: "Remember my name" })).toBeChecked();
  });
});
