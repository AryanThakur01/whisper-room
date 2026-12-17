import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Invite } from "@/chat/share-link";
import { JoinPage } from "@/pages/join/join-page";

const INVITE: Invite = { chatId: "k7Qz2mPaV0bM2rT8wYc1eH", fingerprint: "Xf3a9Lq0VbM2rT8wYc1eHg" };

function renderJoin(invite: Invite | null, join = vi.fn(() => new Promise<void>(() => {}))) {
  render(<JoinPage invite={invite} joinChat={{ join }} />);
  return { join };
}

describe("JoinPage", () => {
  it("invites the person to join", () => {
    renderJoin(INVITE);
    expect(
      screen.getByRole("heading", { level: 1, name: "You're invited to a private chat" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join chat" })).toBeEnabled();
  });

  it("joins with the invite and shows that it is securing the chat", async () => {
    const { join } = renderJoin(INVITE);
    await userEvent.click(screen.getByRole("button", { name: "Join chat" }));
    expect(join).toHaveBeenCalledWith(INVITE);
    expect(screen.getByRole("heading", { name: "Joining room…" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Join chat" })).not.toBeInTheDocument();
  });

  it("explains a broken link and offers to start a new chat", () => {
    renderJoin(null);
    expect(
      screen.getByRole("heading", { level: 1, name: "This link isn't complete" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your own chat" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Join chat" })).not.toBeInTheDocument();
  });
});
