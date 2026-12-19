import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShell } from "./app-shell";

describe("AppShell", () => {
  it("lays out the navbar, chats, main content and details as landmarks", () => {
    render(
      <AppShell navbar={<header>Bar</header>} sidebar={<p>Chats</p>} details={<p>Details</p>}>
        <p>Main</p>
      </AppShell>,
    );
    expect(screen.getByRole("banner")).toHaveTextContent("Bar");
    expect(screen.getByRole("complementary", { name: "Your chats" })).toHaveTextContent("Chats");
    expect(screen.getByRole("main")).toHaveTextContent("Main");
    expect(screen.getByRole("complementary", { name: "Chat details" })).toHaveTextContent(
      "Details",
    );
  });

  it("hides the chats on a phone unless the page wants them", () => {
    const { rerender } = render(
      <AppShell navbar={null} sidebar={<p>Chats</p>}>
        <p>Main</p>
      </AppShell>,
    );
    const chats = () => screen.getByRole("complementary", { name: "Your chats", hidden: true });
    expect(chats()).toHaveClass("hidden");
    rerender(
      <AppShell navbar={null} sidebar={<p>Chats</p>} sidebarOnPhone>
        <p>Main</p>
      </AppShell>,
    );
    expect(chats()).not.toHaveClass("hidden");
  });

  it("leaves the navbar off a phone where the page has its own header", () => {
    render(
      <AppShell navbar={<header>Bar</header>} navbarOnPhone={false}>
        <p>Main</p>
      </AppShell>,
    );
    expect(screen.getByRole("banner", { hidden: true }).parentElement).toHaveClass(
      "hidden",
      "lg:contents",
    );
  });

  it("can give a phone only the chats, as their own screen", () => {
    render(
      <AppShell navbar={null} sidebar={<p>Chats</p>} sidebarOnPhone mainOnPhone={false}>
        <p>Main</p>
      </AppShell>,
    );
    expect(screen.getByRole("main", { hidden: true })).toHaveClass("hidden", "lg:flex");
    expect(screen.getByRole("complementary", { name: "Your chats" })).not.toHaveClass("hidden");
  });
});
