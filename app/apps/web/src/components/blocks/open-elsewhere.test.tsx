import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OpenElsewhere } from "./open-elsewhere";

describe("OpenElsewhere", () => {
  it("says the app is open in another tab and what to do", () => {
    render(<OpenElsewhere />);
    const title = "Whisper Room is open in another tab";
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(/close it and reload this one/)).toBeInTheDocument();
  });
});
