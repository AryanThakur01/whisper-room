import { Smartphone, Timer, UserRoundX } from "lucide-react";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

const TILE = "grid size-14 place-items-center rounded-tile text-accent shadow-raised-sm";

const FACTS = [
  { tile: "bg-tint-lavender", Icon: UserRoundX, label: "No account" },
  { tile: "bg-tint-mint", Icon: Smartphone, label: "Stays on device" },
  { tile: "bg-tint-peach", Icon: Timer, label: "Ends on time" },
] as const;

/** Three small clay tiles with the product's promises. */
function PrivacyBadges() {
  return (
    <ul className="flex justify-center gap-6 sm:gap-10">
      {FACTS.map(({ tile, Icon, label }) => (
        <li key={label} className="flex flex-col items-center gap-2">
          <span className={cn(TILE, tile)}>
            <Icon aria-hidden="true" className="size-6" />
          </span>
          <Text variant="label-sm" tone="muted">
            {label}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export { PrivacyBadges };
