import { Moon, Sun } from "lucide-react";
import type { Mode, Theme } from "@/services/appearance/appearance";
import { cn } from "@/utils/cn";
import { useAppearance } from "@/services/appearance/use-appearance";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";

const THEME_LABELS: Record<Theme, string> = {
  clay: "Clay",
  neu: "Neumorphism",
};

/** Theme and light/dark switches; changes apply to the whole page at once. */
function AppearanceSwitcher({ className }: { className?: string }) {
  const { theme, mode, setTheme, setMode } = useAppearance();

  return (
    <div data-slot="appearance-switcher" className={cn("flex flex-wrap gap-3", className)}>
      <SegmentedControl
        aria-label="Theme"
        value={theme}
        onValueChange={(value) => setTheme(value as Theme)}
      >
        {Object.entries(THEME_LABELS).map(([value, label]) => (
          <SegmentedControlItem key={value} value={value}>
            {label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <SegmentedControl
        aria-label="Mode"
        value={mode}
        onValueChange={(value) => setMode(value as Mode)}
      >
        <SegmentedControlItem value="light">
          <Sun aria-hidden="true" />
          Light
        </SegmentedControlItem>
        <SegmentedControlItem value="dark">
          <Moon aria-hidden="true" />
          Dark
        </SegmentedControlItem>
      </SegmentedControl>
    </div>
  );
}

export { AppearanceSwitcher };
