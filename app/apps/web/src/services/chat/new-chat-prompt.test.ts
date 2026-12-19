import { describe, expect, it, vi } from "vitest";
import { NewChatPrompt } from "./new-chat-prompt";

describe("NewChatPrompt", () => {
  it("opens and closes, telling whoever listens", () => {
    const prompt = new NewChatPrompt();
    const listener = vi.fn();
    prompt.subscribe(listener);
    expect(prompt.isOpen()).toBe(false);
    prompt.open();
    expect(prompt.isOpen()).toBe(true);
    prompt.close();
    expect(prompt.isOpen()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
