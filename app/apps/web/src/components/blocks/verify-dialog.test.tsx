import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { VerifyDialog } from "./verify-dialog";

const CODE = Array.from({ length: 12 }, (_, i) => String(10000 + i));

describe("VerifyDialog", () => {
  it("shows the safety code and how to compare it with the other person", async () => {
    render(
      <VerifyDialog peerName="Alice" safetyCode={() => CODE}>
        <button type="button">Verify</button>
      </VerifyDialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    const dialog = screen.getByRole("dialog", { name: "Verify this chat" });
    expect(within(dialog).getByText(/Compare these numbers with Alice/)).toBeInTheDocument();
    const code = within(dialog).getByRole("list", { name: "Safety code" });
    expect(
      within(code)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(CODE);
  });

  it("says when the code isn't ready yet", async () => {
    render(
      <VerifyDialog peerName="Alice" safetyCode={() => null}>
        <button type="button">Verify</button>
      </VerifyDialog>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(screen.getByText(/available once Alice's first message arrives/)).toBeInTheDocument();
  });
});
