// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Reads `--name: light-dark(#light, #dark)` tokens from a theme file, for one mode. */
function tokens(theme: string, mode: "light" | "dark"): Record<string, string> {
  const css = readFileSync(new URL(`./themes/${theme}.css`, import.meta.url), "utf8");
  const pairs = css.matchAll(/--([a-z0-9-]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/gi);
  return Object.fromEntries(
    [...pairs].map(([, name, light, dark]) => [name, mode === "light" ? light! : dark!]),
  );
}

/** WCAG 2.2 relative luminance and contrast ratio. */
function luminance(hex: string): number {
  const channel = (i: number) => {
    const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

const BACKGROUNDS = [
  "canvas",
  "surface",
  "surface-muted",
  "tint-lavender",
  "tint-mint",
  "tint-peach",
];
// [foreground, backgrounds it appears on, minimum ratio]
const PAIRS: [string, string[], number][] = [
  ["ink", BACKGROUNDS, 4.5],
  ["ink-muted", BACKGROUNDS, 4.5],
  ["accent", ["canvas", "surface", "surface-muted", "tint-lavender"], 4.5],
  ["danger", ["canvas", "surface", "danger-soft"], 4.5],
  ["success", ["tint-mint", "surface", "canvas"], 4.5],
  ["warning", ["tint-peach", "surface", "canvas"], 4.5],
  ["on-accent", ["accent"], 4.5],
  ["on-danger", ["danger"], 4.5],
  // Non-text: the focus ring and the online dot (WCAG 1.4.11).
  ["focus", ["canvas", "surface"], 3],
  ["online", ["surface", "canvas"], 3],
];

describe.each(["clay", "neu"])("%s theme contrast", (theme) => {
  describe.each(["light", "dark"] as const)("%s mode", (mode) => {
    const colours = tokens(theme, mode);
    const cases = PAIRS.flatMap(([fg, bgs, min]) => bgs.map((bg) => [fg, bg, min] as const));

    it.each(cases)("%s on %s reaches %s:1", (fg, bg, min) => {
      expect(colours[fg], `--${fg} missing`).toBeDefined();
      expect(colours[bg], `--${bg} missing`).toBeDefined();
      expect(contrast(colours[fg]!, colours[bg]!)).toBeGreaterThanOrEqual(min);
    });
  });
});
