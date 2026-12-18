import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Composer } from "./composer";

function renderComposer() {
  const onSend = vi.fn();
  render(<Composer onSend={onSend} />);
  const box = screen.getByRole("textbox", { name: "Message" });
  const send = screen.getByRole("button", { name: "Send message" });
  return { onSend, box, send };
}

describe("Composer", () => {
  it("can't send an empty or blank message", async () => {
    const { box, send } = renderComposer();
    expect(send).toBeDisabled();
    await userEvent.type(box, "   ");
    expect(send).toBeDisabled();
  });

  it("sends the trimmed text and clears the box", async () => {
    const { onSend, box, send } = renderComposer();
    await userEvent.type(box, "  hi there  ");
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledWith("hi there");
    expect(box).toHaveValue("");
  });

  it("sends with Enter", async () => {
    const { onSend, box } = renderComposer();
    await userEvent.type(box, "hi{Enter}");
    expect(onSend).toHaveBeenCalledWith("hi");
  });

  it("refuses more than 4,000 characters and says how far over it is", async () => {
    const { box, send } = renderComposer();
    await userEvent.click(box);
    await userEvent.paste("a".repeat(4001));
    expect(send).toBeDisabled();
    expect(screen.getByText("4001 / 4000")).toBeInTheDocument();
  });
});
