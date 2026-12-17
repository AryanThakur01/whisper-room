import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Text } from "@/components/elements/text";

describe("Text", () => {
  it("renders body copy as a paragraph by default", () => {
    render(<Text>Nothing is stored</Text>);
    const text = screen.getByText("Nothing is stored");
    expect(text.tagName).toBe("P");
    expect(text).toHaveClass("text-body", "text-ink");
  });

  it.each([
    ["display", "H1"],
    ["headline", "H2"],
    ["heading", "H3"],
    ["title", "H4"],
    ["label", "SPAN"],
    ["code", "CODE"],
  ] as const)("renders %s as <%s>", (variant, tag) => {
    render(<Text variant={variant}>Sample</Text>);
    expect(screen.getByText("Sample").tagName).toBe(tag);
  });

  it("lets `as` choose the element", () => {
    render(
      <Text variant="display" as="p">
        Big but not a heading
      </Text>,
    );
    expect(screen.getByText("Big but not a heading").tagName).toBe("P");
  });

  it("applies the tone and merges extra classes", () => {
    render(
      <Text tone="muted" className="max-w-prose">
        Muted
      </Text>,
    );
    expect(screen.getByText("Muted")).toHaveClass("text-ink-muted", "max-w-prose");
  });
});
