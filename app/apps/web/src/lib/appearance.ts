const THEMES = ["clay", "neu"] as const;
const MODES = ["light", "dark"] as const;
const STORAGE_KEY = "whisper-room:appearance";

type Theme = (typeof THEMES)[number];
type Mode = (typeof MODES)[number];

interface Appearance {
  theme: Theme;
  mode: Mode;
}

const DEFAULT_APPEARANCE: Appearance = { theme: "clay", mode: "light" };

/** Theme and light/dark mode: a display preference kept in localStorage, never chat data. */
class AppearanceStore {
  static readonly THEMES = THEMES;
  static readonly MODES = MODES;
  static readonly DEFAULT = DEFAULT_APPEARANCE;

  static load(storage: Storage = localStorage): Appearance {
    try {
      const saved = JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}");
      const theme = THEMES.includes(saved.theme) ? saved.theme : DEFAULT_APPEARANCE.theme;
      const mode = MODES.includes(saved.mode) ? saved.mode : DEFAULT_APPEARANCE.mode;
      return { theme, mode };
    } catch {
      return DEFAULT_APPEARANCE;
    }
  }

  static save(appearance: Appearance, storage: Storage = localStorage): void {
    storage.setItem(STORAGE_KEY, JSON.stringify(appearance));
  }

  /** Sets data-theme and data-mode on <html>; the CSS tokens do the rest. */
  static apply(appearance: Appearance, root: HTMLElement = document.documentElement): void {
    root.dataset.theme = appearance.theme;
    root.dataset.mode = appearance.mode;
  }
}

export { AppearanceStore, type Appearance, type Mode, type Theme };
