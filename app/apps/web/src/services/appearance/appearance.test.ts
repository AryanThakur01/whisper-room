import { beforeEach, describe, expect, it } from "vitest";
import { AppearanceStore } from "@/services/appearance/appearance";

const KEY = "whisper-room:appearance";

beforeEach(() => localStorage.clear());

describe("AppearanceStore", () => {
  it("defaults to clay in light mode", () => {
    expect(AppearanceStore.load()).toEqual({ theme: "clay", mode: "light" });
  });

  it("remembers a saved choice", () => {
    AppearanceStore.save({ theme: "neu", mode: "dark" });
    expect(AppearanceStore.load()).toEqual({ theme: "neu", mode: "dark" });
  });

  it("falls back to defaults for unknown or broken values", () => {
    localStorage.setItem(KEY, JSON.stringify({ theme: "glass", mode: "dim" }));
    expect(AppearanceStore.load()).toEqual(AppearanceStore.DEFAULT);
    localStorage.setItem(KEY, "not json");
    expect(AppearanceStore.load()).toEqual(AppearanceStore.DEFAULT);
  });

  it("applies the choice to the root element", () => {
    const root = document.createElement("html");
    AppearanceStore.apply({ theme: "neu", mode: "dark" }, root);
    expect(root.dataset).toMatchObject({ theme: "neu", mode: "dark" });
  });
});
