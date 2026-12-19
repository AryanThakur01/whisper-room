import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KeyMismatchError } from "@whisper-room/protocol";
import type { Invite } from "@/services/chat/share-link";
import { JoinPage } from "@/pages/join/join-page";
import { RelayRequestError } from "@/services/relay/relay-request-error";

const INVITE: Invite = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", fingerprint: "Xf3a9Lq0VbM2rT8wYc1eHg" };
const pending = () => new Promise<never>(() => {});

type Join = (invite: Invite) => Promise<{ chatId: string }>;

function renderJoin(invite: Invite | null, join: Join = vi.fn(pending), openChat = vi.fn()) {
  render(<JoinPage invite={invite} joinChat={{ join }} openChat={openChat} />);
  return { join };
}

async function clickJoin() {
  await userEvent.click(screen.getByRole("button", { name: /Join chat/ }));
}

describe("JoinPage", () => {
  it("invites the person to join", () => {
    renderJoin(INVITE);
    const title = "You're invited to a private chat";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Join chat/ })).toBeEnabled();
  });

  it("joins with the invite and shows that it is securing the chat", async () => {
    const { join } = renderJoin(INVITE);
    await clickJoin();
    expect(join).toHaveBeenCalledWith(INVITE);
    expect(screen.getByRole("heading", { name: "Joining room…" })).toBeInTheDocument();
  });

  it("opens the chat once the guest holds the seat", async () => {
    const openChat = vi.fn();
    renderJoin(
      INVITE,
      vi.fn(async () => ({ chatId: INVITE.chatId })),
      openChat,
    );
    await clickJoin();
    await vi.waitFor(() => expect(openChat).toHaveBeenCalledWith(INVITE.chatId));
  });

  it("explains a broken link and offers to start a new chat", () => {
    renderJoin(null);
    const title = "This link isn't complete";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your own chat" })).toHaveAttribute("href", "/");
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

  it("offers to try again when the relay can't be reached", async () => {
    const join = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockImplementation(pending);
    renderJoin(INVITE, join);
    await clickJoin();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't reach Whisper Room");
    await clickJoin();
    expect(join).toHaveBeenCalledTimes(2);
  });
});
