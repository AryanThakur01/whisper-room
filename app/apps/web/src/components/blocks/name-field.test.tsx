import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useNameChoice } from "@/hooks/use-name-choice";
import { NameMemory } from "@/services/profile/name-memory";
import { NameField } from "./name-field";

/** The field wired to a real NameMemory on localStorage, as the pages use it. */
function Harness() {
  const choice = useNameChoice(new NameMemory(localStorage));
  return (
    <>
      <NameField
        name={choice.name}
        remember={choice.remember}
        onNameChange={choice.changeName}
        onRememberChange={choice.changeRemember}
      />
      <output>{choice.name}</output>
    </>
  );
}

const nameBox = () => screen.getByRole("textbox", { name: "Your name" });
const rememberBox = () => screen.getByRole("checkbox", { name: "Remember my name" });

beforeEach(() => localStorage.clear());

describe("NameField", () => {
  it("starts empty and unticked, keeping nothing on the device", async () => {
    render(<Harness />);
    expect(nameBox()).toHaveValue("");
    expect(rememberBox()).not.toBeChecked();
    await userEvent.type(nameBox(), "Alice");
    expect(localStorage.length).toBe(0);
  });

  it("remembers the name once ticked, and fills it in next time", async () => {
    const { unmount } = render(<Harness />);
    await userEvent.type(nameBox(), "Alice");
    await userEvent.click(rememberBox());
    unmount();
    render(<Harness />);
    expect(nameBox()).toHaveValue("Alice");
    expect(rememberBox()).toBeChecked();
  });

  it("keeps a remembered name up to date as it's edited", async () => {
    const { unmount } = render(<Harness />);
    await userEvent.click(rememberBox());
    await userEvent.type(nameBox(), "Bob");
    unmount();
    render(<Harness />);
    expect(nameBox()).toHaveValue("Bob");
  });

  it("deletes the saved name when unticked", async () => {
    new NameMemory(localStorage).remember("Alice");
    render(<Harness />);
    await userEvent.click(rememberBox());
    expect(localStorage.length).toBe(0);
  });
});
