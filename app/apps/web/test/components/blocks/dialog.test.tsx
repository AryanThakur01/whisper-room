import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/blocks/dialog";

function EndChat() {
  return (
    <Dialog>
      <DialogTrigger>End chat</DialogTrigger>
      <DialogContent>
        <DialogTitle>End this chat?</DialogTitle>
        <DialogDescription>Messages disappear for both of you.</DialogDescription>
        <DialogClose>Keep chatting</DialogClose>
      </DialogContent>
    </Dialog>
  );
}

describe("Dialog", () => {
  it("opens as a named, described dialog", async () => {
    render(<EndChat />);
    await userEvent.click(screen.getByRole("button", { name: "End chat" }));
    const dialog = screen.getByRole("dialog", { name: "End this chat?" });
    expect(dialog).toHaveAccessibleDescription("Messages disappear for both of you.");
  });

  it("closes from its close button and from Escape", async () => {
    render(<EndChat />);
    await userEvent.click(screen.getByRole("button", { name: "End chat" }));
    await userEvent.click(screen.getByRole("button", { name: "Keep chatting" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "End chat" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
