import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareButton } from "./share-button";

const LINK = "https://whisperroom.app/chats/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";

afterEach(() => vi.unstubAllGlobals());

function withShare(share: (data: ShareData) => Promise<void>) {
  vi.stubGlobal("navigator", { ...navigator, share, canShare: () => true });
}

describe("ShareButton", () => {
  it("is hidden where the browser has no share sheet", () => {
    vi.stubGlobal("navigator", { ...navigator, share: undefined });
    render(<ShareButton link={LINK} />);
    expect(screen.queryByRole("button", { name: "Share" })).not.toBeInTheDocument();
  });

  it("opens the share sheet with the link", async () => {
    const share = vi.fn(async () => {});
    withShare(share);
    render(<ShareButton link={LINK} />);
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: LINK }));
  });

  it("treats closing the share sheet as nothing went wrong", async () => {
    withShare(() => Promise.reject(new DOMException("cancelled", "AbortError")));
    render(<ShareButton link={LINK} />);
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says so when sharing fails, so the person can copy instead", async () => {
    withShare(() => Promise.reject(new DOMException("denied", "NotAllowedError")));
    render(<ShareButton link={LINK} />);
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't share. Copy the link instead.",
    );
  });
});
