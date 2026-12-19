import type { ReactNode } from "react";
import { MessageSquareOff } from "lucide-react";
import { Text } from "@/components/elements/text";

type EndedPanelProps = {
  title: string;
  description: string;
  /** What to do next: buttons or links. */
  children: ReactNode;
};

/** A chat that can't go on (ended, expired, full, not here): a short reason and where to go next. */
function EndedPanel({ title, description, children }: EndedPanelProps) {
  return (
    <section
      aria-labelledby="ended-title"
      className="m-3 flex flex-1 flex-col items-center justify-center gap-4 rounded-card bg-surface p-8 text-center shadow-raised lg:m-0"
    >
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-card bg-surface-muted text-ink-muted"
      >
        <MessageSquareOff className="size-6" />
      </span>
      <div className="flex max-w-sm flex-col gap-1.5">
        <Text id="ended-title" variant="heading" as="h1">
          {title}
        </Text>
        <Text variant="body-sm" tone="muted">
          {description}
        </Text>
      </div>
      <div className="flex flex-wrap justify-center gap-2">{children}</div>
    </section>
  );
}

export { EndedPanel };
