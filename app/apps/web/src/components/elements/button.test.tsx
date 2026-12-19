import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/elements/button";

describe("Button", () => {
  it("is a primary button that does not submit forms by default", () => {
    render(<Button>Start a chat</Button>);
    const button = screen.getByRole("button", { name: "Start a chat" });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveClass("bg-accent", "text-on-accent");
  });

  it("applies variant, size and full width", () => {
    render(
      <Button variant="danger" size="lg" fullWidth>
        End chat
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveClass("bg-danger", "h-11", "w-full");
  });

  it("calls onClick, but not when disabled", async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Copy</Button>);
    await userEvent.click(screen.getByRole("button"));
    rerender(
      <Button onClick={onClick} disabled>
        Copy
      </Button>,
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders its child instead with asChild", () => {
    render(
      <Button asChild variant="secondary">
        <a href="/components">Components</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Components" });
    expect(link).toHaveClass("bg-surface");
    expect(link).not.toHaveAttribute("type");
  });
});
