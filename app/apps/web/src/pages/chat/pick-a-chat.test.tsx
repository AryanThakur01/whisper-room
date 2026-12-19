import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PickAChat } from "./pick-a-chat";

describe("PickAChat", () => {
  it("asks to pick a chat, and starts a new one", async () => {
    const onNewChat = vi.fn();
    render(<PickAChat hasChats onNewChat={onNewChat} onLearn={vi.fn()} />);
    expect(
      screen.getByRole("heading", { name: "Pick a chat, or start a new one" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "New chat" }));
    expect(onNewChat).toHaveBeenCalled();
  });

  it("links to how chats are protected", async () => {
    const onLearn = vi.fn();
    render(<PickAChat hasChats onNewChat={vi.fn()} onLearn={onLearn} />);
    await userEvent.click(screen.getByRole("button", { name: "How it works" }));
    expect(onLearn).toHaveBeenCalled();
  });

  it("says there are none yet when the list is empty", () => {
    render(<PickAChat hasChats={false} onNewChat={vi.fn()} onLearn={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "No chats yet" })).toBeInTheDocument();
  });
});
