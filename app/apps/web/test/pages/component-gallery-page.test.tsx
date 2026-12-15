import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComponentGalleryPage } from "@/pages/component-gallery/component-gallery-page";

const CATEGORIES = ["Typography", "Actions", "Surfaces", "Inputs", "Status", "Overlays"];

describe("ComponentGalleryPage", () => {
  it("shows every category, each linked from the top", () => {
    render(<ComponentGalleryPage />);
    for (const category of CATEGORIES) {
      expect(screen.getByRole("region", { name: category })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: category })).toHaveAttribute(
        "href",
        expect.stringMatching(/^#/),
      );
    }
  });

  it("offers the theme and mode switches", () => {
    render(<ComponentGalleryPage />);
    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "Mode" })).toBeInTheDocument();
  });
});
