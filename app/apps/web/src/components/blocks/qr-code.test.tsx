import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { QrCode } from "./qr-code";

const LINK = "http://localhost:5173/chats/k7Qz2mPaV0bM2rT8wYc1eH#Xf3a9Lq0VbM2rT8wYc1eHg";

const drawing = () => screen.getByRole("img", { name: "QR code of the link" });
const modules = () => drawing().querySelector("path")?.getAttribute("d") ?? "";

describe("QrCode", () => {
  it("draws the value as a labelled image", () => {
    render(<QrCode value={LINK} label="QR code of the link" />);
    expect(drawing().tagName).toBe("svg");
    expect(modules()).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it("draws a different code for a different value", () => {
    const { rerender } = render(<QrCode value={LINK} label="QR code of the link" />);
    const first = modules();
    rerender(<QrCode value={`${LINK}x`} label="QR code of the link" />);
    expect(modules()).not.toBe(first);
  });

  it("leaves a quiet zone of four modules around the code", () => {
    render(<QrCode value={LINK} label="QR code of the link" />);
    const [, , width] = drawing().getAttribute("viewBox")!.split(" ").map(Number);
    const xs = [...modules().matchAll(/M(\d+) /g)].map((match) => Number(match[1]));
    expect(Math.min(...xs)).toBe(4);
    expect(Math.max(...xs)).toBe(width! - 5);
  });
});
