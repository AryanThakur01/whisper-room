import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/services/chat/chat-sessions";
import { MessageBubble } from "./message-bubble";

const MINE: ChatMessage = { id: "m1", body: "hi", ts: 1, from: "me", status: "sending" };

describe("MessageBubble", () => {
  it.each([
    ["sending", "Sending…"],
    ["sent", "Sent"],
    ["failed", "Not sent"],
  ] as const)("shows %s as %s under your own message", (status, label) => {
    render(<MessageBubble message={{ ...MINE, status }} />);
    expect(screen.getByText("hi")).toBeInTheDocument();
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("puts your messages on the right and theirs on the left", () => {
    const { rerender, container } = render(<MessageBubble message={MINE} />);
    expect(container.firstElementChild).toHaveAttribute("data-from", "me");
    rerender(<MessageBubble message={{ ...MINE, from: "them", status: "received" }} />);
    expect(container.firstElementChild).toHaveAttribute("data-from", "them");
  });

  it("shows no status under the other person's message", () => {
    render(<MessageBubble message={{ ...MINE, from: "them", status: "received" }} />);
    expect(screen.queryByText(/Sending|Sent|Not sent/)).not.toBeInTheDocument();
  });
});
