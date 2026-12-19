import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/elements/button";
import { RelayRequestError } from "@/services/relay/relay-request-error";
import { EndChatDialog } from "./end-chat-dialog";

function renderDialog(onConfirm: () => Promise<void>) {
  render(
    <EndChatDialog onConfirm={onConfirm}>
      <Button>End chat</Button>
    </EndChatDialog>,
  );
}

const open = () => userEvent.click(screen.getByRole("button", { name: "End chat" }));
const confirm = () => userEvent.click(screen.getByRole("button", { name: "End for both of us" }));

describe("EndChatDialog", () => {
  it("asks before ending, and explains it can't be undone", async () => {
    const onConfirm = vi.fn(async () => {});
    renderDialog(onConfirm);
    await open();
    expect(screen.getByRole("heading", { name: "End this chat?" })).toBeInTheDocument();
    expect(screen.getByText(/deleted for both of you and can't be undone/)).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("ends the chat only on confirm, then closes", async () => {
    const onConfirm = vi.fn(async () => {});
    renderDialog(onConfirm);
    await open();
    await confirm();
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the chat when cancelled", async () => {
    const onConfirm = vi.fn(async () => {});
    renderDialog(onConfirm);
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Keep chat" }));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("says so and stays open when the chat couldn't be ended", async () => {
    renderDialog(() => Promise.reject(new Error("offline")));
    await open();
    await confirm();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't end the chat");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("can't be confirmed twice while ending", async () => {
    const onConfirm = vi.fn(() => new Promise<void>(() => {}));
    renderDialog(onConfirm);
    await open();
    await confirm();
    expect(screen.getByRole("button", { name: "Ending…" })).toBeDisabled();
  });

  it("says to wait when ending is rate limited", async () => {
    renderDialog(() =>
      Promise.reject(new RelayRequestError({ code: "RATE_LIMITED", message: "" })),
    );
    await open();
    await confirm();
    expect(await screen.findByRole("alert")).toHaveTextContent("Wait a minute, then try again.");
  });

  it("can be opened from outside, as from a menu item", async () => {
    const onConfirm = vi.fn(async () => {});
    const onOpenChange = vi.fn();
    render(<EndChatDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} />);
    await confirm();
    expect(onConfirm).toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
