import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useChatTimeLeft } from "./use-chat-time-left";

const NOW = 1_000_000;
const clock = { now: () => NOW };

describe("useChatTimeLeft", () => {
  it("counts down to the chat's end without ending it early", () => {
    const sessions = { end: vi.fn() };
    const { result } = renderHook(() => useChatTimeLeft(sessions, "c1", NOW + 5000, clock));
    expect(result.current).toBe(5000);
    expect(sessions.end).not.toHaveBeenCalled();
  });

  it("ends the chat as expired once its time is up, and never goes below zero", () => {
    const sessions = { end: vi.fn() };
    const { result } = renderHook(() => useChatTimeLeft(sessions, "c1", NOW - 1, clock));
    expect(result.current).toBe(0);
    expect(sessions.end).toHaveBeenCalledWith("c1", "expired");
  });
});
