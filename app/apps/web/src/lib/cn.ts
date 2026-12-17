import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const TEXT_SIZES = [
  "hero",
  "hero-sm",
  "display",
  "display-sm",
  "headline",
  "headline-sm",
  "heading",
  "title",
  "body-lg",
  "body",
  "body-sm",
  "label-lg",
  "label",
  "label-sm",
  "code",
  "code-sm",
];
const SHADOWS = [
  "raised",
  "raised-sm",
  "raised-xs",
  "hover",
  "solid",
  "solid-hover",
  "solid-pressed",
  "sunken",
];
const RADII = ["card", "tile", "control", "bubble"];

// Teaches tailwind-merge our token names, so `text-label` and `text-ink` don't cancel out.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: TEXT_SIZES, shadow: SHADOWS, radius: RADII } },
});

/** Joins class names and lets later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
