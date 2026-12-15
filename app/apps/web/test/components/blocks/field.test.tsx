import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "@/components/blocks/field";
import { Input } from "@/components/elements/input";

describe("Field", () => {
  it("labels its control", () => {
    render(
      <Field label="Your name">
        <Input placeholder="Guest" />
      </Field>,
    );
    expect(screen.getByLabelText("Your name")).toHaveAttribute("placeholder", "Guest");
  });

  it("describes its control with the hint", () => {
    render(
      <Field label="Your name" hint="Shown to the other person">
        <Input />
      </Field>,
    );
    expect(screen.getByLabelText("Your name")).toHaveAccessibleDescription(
      "Shown to the other person",
    );
  });

  it("shows an error instead of the hint and marks the control invalid", () => {
    render(
      <Field label="Your name" hint="Shown to the other person" error="Use 32 characters or fewer">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText("Your name");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use 32 characters or fewer");
    expect(screen.queryByText("Shown to the other person")).not.toBeInTheDocument();
  });
});
