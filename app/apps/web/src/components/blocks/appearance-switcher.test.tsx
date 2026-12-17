import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { AppearanceSwitcher } from "@/components/blocks/appearance-switcher";
import { AppearanceStore } from "@/services/appearance/appearance";

beforeEach(() => localStorage.clear());

describe("AppearanceSwitcher", () => {
  it("starts on clay and light", () => {
    render(<AppearanceSwitcher />);
    expect(screen.getByRole("radio", { name: "Clay" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Light" })).toBeChecked();
  });

  it("switches theme and mode on the page and remembers them", async () => {
    render(<AppearanceSwitcher />);
    await userEvent.click(screen.getByRole("radio", { name: "Neumorphism" }));
    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.dataset).toMatchObject({ theme: "neu", mode: "dark" });
    expect(AppearanceStore.load()).toEqual({ theme: "neu", mode: "dark" });
  });
});
