import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SegmentedControl, SegmentedControlItem } from "@/components/blocks/segmented-control";

function Lifetime({ onValueChange = vi.fn() }) {
  return (
    <SegmentedControl aria-label="Chat lasts" defaultValue="24" onValueChange={onValueChange}>
      <SegmentedControlItem value="1">1 h</SegmentedControlItem>
      <SegmentedControlItem value="6">6 h</SegmentedControlItem>
      <SegmentedControlItem value="24">24 h</SegmentedControlItem>
    </SegmentedControl>
  );
}

describe("SegmentedControl", () => {
  it("is a radio group with the default option checked", () => {
    render(<Lifetime />);
    expect(screen.getByRole("radiogroup", { name: "Chat lasts" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "24 h" })).toBeChecked();
  });

  it("selects an option on click", async () => {
    const onValueChange = vi.fn();
    render(<Lifetime onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "6 h" }));
    expect(screen.getByRole("radio", { name: "6 h" })).toBeChecked();
    expect(onValueChange).toHaveBeenCalledWith("6");
  });
});
