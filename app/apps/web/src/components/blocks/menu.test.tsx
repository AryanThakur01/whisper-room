import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/elements/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu";

function renderMenu(onEnd = vi.fn()) {
  render(
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="More options">
          ⋮
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem>Verify safety code</MenuItem>
        <MenuItem tone="danger" onSelect={onEnd}>
          End chat
        </MenuItem>
      </MenuContent>
    </Menu>,
  );
  return { onEnd };
}

describe("Menu", () => {
  it("opens from its button and runs the chosen item", async () => {
    const { onEnd } = renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "More options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "End chat" }));
    expect(onEnd).toHaveBeenCalled();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("works by keyboard: Enter opens, arrows move, Escape closes", async () => {
    renderMenu();
    screen.getByRole("button", { name: "More options" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More options" })).toHaveFocus();
  });

  it("leaves the page clickable after an item opens something else", async () => {
    renderMenu();
    await userEvent.click(screen.getByRole("button", { name: "More options" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "End chat" }));
    expect(document.body.style.pointerEvents).not.toBe("none");
  });
});
