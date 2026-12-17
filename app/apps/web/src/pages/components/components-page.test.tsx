import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComponentsPage } from "@/pages/components/components-page";

const CATEGORIES = ["Typography", "Actions", "Surfaces", "Inputs", "Status", "Overlays"];

describe("ComponentsPage", () => {
  it("shows every category, each linked from the top", () => {
    render(<ComponentsPage />);
    for (const category of CATEGORIES) {
      expect(screen.getByRole("region", { name: category })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: category })).toHaveAttribute(
        "href",
        expect.stringMatching(/^#/),
      );
    }
  });

  it("offers the theme and mode switches", () => {
    render(<ComponentsPage />);
    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Mode" })).toBeInTheDocument();
  });
});
