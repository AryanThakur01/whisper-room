import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Navbar } from "./navbar";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.dataset.mode = "light";
});

function renderNavbar() {
  const props = {
    onHome: vi.fn(),
    onChats: vi.fn(),
    onNewChat: vi.fn(),
    onSection: vi.fn(),
    chatCount: 2,
  };
  render(<Navbar {...props} />);
  return props;
}

describe("Navbar", () => {
  it("links to the repo and goes home from the logo", async () => {
    const { onHome } = renderNavbar();
    expect(screen.getByRole("link", { name: "Source code on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/AryanThakur01/whisper-room",
    );
    await userEvent.click(screen.getByRole("link", { name: "Whisper Room home" }));
    expect(onHome).toHaveBeenCalled();
  });

  it("goes to your chats, showing how many there are", async () => {
    const { onChats } = renderNavbar();
    const chats = screen.getByRole("link", { name: "Chats, 2" });
    expect(chats).toHaveAttribute("href", "/chats");
    await userEvent.click(chats);
    expect(onChats).toHaveBeenCalled();
  });

  it("has no New chat button of its own", () => {
    renderNavbar();
    expect(screen.queryByRole("button", { name: "New chat" })).not.toBeInTheDocument();
  });

  it("jumps to the explainer sections", async () => {
    const { onSection } = renderNavbar();
    await userEvent.click(screen.getByRole("link", { name: "Security" }));
    expect(onSection).toHaveBeenCalledWith("security");
  });

  it("switches between light and dark, and says which it will switch to", async () => {
    renderNavbar();
    await userEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.dataset.mode).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument();
  });

  it("offers the same places from the ⋮ menu on small screens", async () => {
    renderNavbar();
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("menuitem", { name: /Your chats/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /How it works/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Aryan Thakur/ })).toBeInTheDocument();
  });
});
