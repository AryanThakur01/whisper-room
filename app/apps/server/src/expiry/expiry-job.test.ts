import { afterEach, describe, expect, it, vi } from "vitest";
import { ExpiryJob } from "./expiry-job";

const EVERY_MINUTE = 60_000;

function jobWith(deleteExpired: () => Promise<string[]>) {
  const notify = vi.fn();
  const job = new ExpiryJob({ deleteExpired }, notify, EVERY_MINUTE);
  return { job, notify };
}

afterEach(() => vi.useRealTimers());

describe("ExpiryJob", () => {
  it("tells each expired chat that it ended", async () => {
    const { job, notify } = jobWith(async () => ["chat-a", "chat-b"]);
    await job.runOnce();
    expect(notify.mock.calls).toEqual([["chat-a"], ["chat-b"]]);
  });

  it("runs every minute until stopped", async () => {
    vi.useFakeTimers();
    const deleteExpired = vi.fn(async () => []);
    const { job } = jobWith(deleteExpired);
    const stop = job.start();
    await vi.advanceTimersByTimeAsync(3 * EVERY_MINUTE);
    expect(deleteExpired).toHaveBeenCalledTimes(3);
    stop();
    await vi.advanceTimersByTimeAsync(3 * EVERY_MINUTE);
    expect(deleteExpired).toHaveBeenCalledTimes(3);
  });

  it("survives a failed run, and tries again next time", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const deleteExpired = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValue([]);
    const { job } = jobWith(deleteExpired);
    const stop = job.start();
    await vi.advanceTimersByTimeAsync(2 * EVERY_MINUTE);
    expect(deleteExpired).toHaveBeenCalledTimes(2);
    stop();
  });
});
