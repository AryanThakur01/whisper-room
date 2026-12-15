import { Lock } from "lucide-react";
import { Chip } from "@/components/elements/chip";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";
import { cn } from "@/lib/cn";

/** Logo and the encryption promise, at the top of every screen. */
function AppHeader({ className }: { className?: string }) {
  const classes = cn(
    "mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-6 sm:px-8",
    className,
  );
  return (
    <header data-slot="app-header" className={classes}>
      <div className="flex items-center gap-3">
        <IconBadge className="shadow-raised-xs">
          <Lock />
        </IconBadge>
        <Text variant="title" as="span">
          Whisper Room
        </Text>
      </div>
      <Chip tone="mint">
        <Lock aria-hidden="true" />
        <span className="sm:hidden">Encrypted</span>
        <span className="hidden sm:inline">End to end encrypted</span>
      </Chip>
    </header>
  );
}

export { AppHeader };
