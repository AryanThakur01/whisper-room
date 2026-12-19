// PRD R38: up to 32 characters, "Guest" when blank.
const MAX_LENGTH = 32;
const FALLBACK = "Guest";
// Control and invisible formatting characters (newlines, bidi overrides) never belong in a name;
// the zero-width joiners stay, since emoji like 👨‍👩‍👧 and some scripts are built with them.
const CONTROL = /(?![\u200C\u200D])[\p{Cc}\p{Cf}]/gu;
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Display names: cleaned the same way when typed and when received from the other person. */
class DisplayName {
  /** Trimmed, single spaced, no control characters, at most 32 visible characters. */
  static clean(raw: string): string {
    if (typeof raw !== "string") return "";
    const text = raw.replace(CONTROL, " ").replace(/\s+/g, " ").trim();
    const visible = Array.from(graphemes.segment(text), (part) => part.segment);
    return visible.slice(0, MAX_LENGTH).join("").trim();
  }

  static show(name: string | null | undefined): string {
    return DisplayName.clean(name ?? "") || FALLBACK;
  }
}

export { DisplayName };
