import type { ReactNode } from "react";
import { Clock, Lock, Trash2 } from "lucide-react";
import { Card } from "@/components/elements/card";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";

const FACTS = [
  { tone: "lavender", Icon: Lock, label: "No account needed" },
  { tone: "mint", Icon: Trash2, label: "Nothing is stored" },
  { tone: "peach", Icon: Clock, label: "Ends when time runs out" },
] as const;

type ScreenIntroProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

/** The left column of a screen: headline, one line of context, the privacy facts. */
function ScreenIntro({ title, description, children }: ScreenIntroProps) {
  return (
    <section className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Text variant="display" wrap="balance">
          {title}
        </Text>
        <Text variant="body-lg" tone="muted" wrap="pretty">
          {description}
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
      {children}
    </section>
  );
}

export { ScreenIntro };
