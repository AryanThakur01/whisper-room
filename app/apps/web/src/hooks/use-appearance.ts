import { useState } from "react";
import {
  AppearanceStore,
  type Appearance,
  type Mode,
  type Theme,
} from "@/services/appearance/appearance";

/** Current appearance plus setters that apply and remember each change. */
function useAppearance() {
  const [appearance, setAppearance] = useState(() => AppearanceStore.load());

  const update = (change: Partial<Appearance>) => {
    const next = { ...appearance, ...change };
    AppearanceStore.apply(next);
    AppearanceStore.save(next);
    setAppearance(next);
  };

  const setTheme = (theme: Theme) => update({ theme });
  const setMode = (mode: Mode) => update({ mode });
  return { ...appearance, setTheme, setMode };
}

export { useAppearance };
