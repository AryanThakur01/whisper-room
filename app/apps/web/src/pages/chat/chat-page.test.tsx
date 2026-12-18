import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ChatSession } from "@/services/chat/chat-sessions";
import { ChatPage } from "./chat-page";

const CHAT_ID = "k7Qz2mPaV0bM2rT8wYc1eH";

function renderChat(session: Partial<ChatSession> | undefined) {
  const sessions = { get: () => session as ChatSession | undefined };
  render(<ChatPage chatId={CHAT_ID} sessions={sessions} onSend={() => {}} />);
}

describe("ChatPage", () => {
  it("shows who the chat is with and that it is secured", () => {
    renderChat({ chatId: CHAT_ID, role: "host", peer: { name: "Guest" } });
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
    expect(
      screen.getByText("Chat secured. Only the two of you can read these."),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Message" })).toBeInTheDocument();
  });

  it("calls the other person Guest until their name is known", () => {
    renderChat({ chatId: CHAT_ID, role: "guest", peer: null });
    expect(screen.getByRole("heading", { name: "Guest" })).toBeInTheDocument();
  });

  it("explains when this tab doesn't hold the chat, and offers a new one", () => {
    renderChat(undefined);
    const title = "This chat isn't open here";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start your own chat" })).toHaveAttribute("href", "/");
  });
});
