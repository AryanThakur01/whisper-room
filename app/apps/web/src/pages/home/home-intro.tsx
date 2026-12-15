import { Clock, Lock, Trash2 } from "lucide-react";
import { Card } from "@/components/elements/card";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";
import { cn } from "@/lib/cn";

const FACTS = [
  { tone: "lavender", Icon: Lock, label: "No account needed" },
  { tone: "mint", Icon: Trash2, label: "Nothing is stored" },
  { tone: "peach", Icon: Clock, label: "Ends when time runs out" },
] as const;

const STEPS = ["Start", "Share the link", "Talk"];

/** The pitch beside the start card: headline, privacy facts, how it works. */
function HomeIntro({ className }: { className?: string }) {
  return (
    <section className={cn("flex flex-col gap-8", className)}>
      <div className="flex flex-col gap-4">
        <Text variant="display" wrap="balance">
          Private chat from a link.
        </Text>
        <Text variant="body-lg" tone="muted" wrap="pretty">
          End to end encrypted. No account. Nothing stored.
        </Text>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {FACTS.map(({ tone, Icon, label }) => (
          <Card key={label} asChild size="tile" tone={tone}>
            <li>
              <IconBadge>
                <Icon />
              </IconBadge>
              <Text variant="label">{label}</Text>
            </li>
          </Card>
        ))}
      </ul>
      <Card size="tile" className="hidden flex-row items-center gap-4 lg:flex">
        {STEPS.map((step, index) => (
          <div key={step} className="flex flex-1 items-center gap-3 last:flex-none">
            <Text
              variant="label"
              numeric
              className="grid size-8 place-items-center rounded-full bg-surface-muted"
            >
              {index + 1}
            </Text>
            <Text variant="label-lg">{step}</Text>
            {index < STEPS.length - 1 && (
              <span className="flex-1 border-b-2 border-dashed border-blob-1" />
            )}
          </div>
        ))}
      </Card>
    </section>
  );
}

export { HomeIntro };
