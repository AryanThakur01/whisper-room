import { LogOut } from "lucide-react";
import { TimeRing } from "@/components/blocks/time-ring";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

const STEPS = [
  "They open the link. Their browser checks your keys against the code after #.",
  "Keys are agreed with X3DH; the chat locks to the two of you.",
  "You both see each other here, and can compare a safety code.",
];

type WaitingDetailsProps = {
  shareLeft: number;
  timeLeft: string;
  endsText: string;
  onEnd: () => void;
};

/** Beside the invite on wide screens: time left, what happens next, and Cancel. */
function WaitingDetails({ shareLeft, timeLeft, endsText, onEnd }: WaitingDetailsProps) {
  return (
    <div className="flex w-73 shrink-0 flex-col gap-4 overflow-auto">
      <section
        aria-labelledby="waiting-time"
        className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-raised"
      >
        <Text
          id="waiting-time"
          variant="label-sm"
          tone="muted"
          as="h2"
          className="uppercase tracking-wider"
        >
          Time left
        </Text>
        <div className="flex items-center gap-4">
          <TimeRing shareLeft={shareLeft} className="size-18 shrink-0" />
          <div>
            <Text variant="heading" numeric>
              {timeLeft}
            </Text>
            <Text variant="body-sm" tone="muted">
              {endsText}
            </Text>
          </div>
        </div>
      </section>
      <section
        aria-labelledby="next-steps"
        className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-raised"
      >
        <Text
          id="next-steps"
          variant="label-sm"
          tone="muted"
          as="h2"
          className="uppercase tracking-wider"
        >
          What happens next
        </Text>
        <ol className="flex flex-col gap-3">
          {STEPS.map((step, index) => (
            <li key={step} className="flex items-start gap-2.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-md bg-tint-lavender text-label-sm text-accent">
                {index + 1}
              </span>
              <Text variant="body-sm">{step}</Text>
            </li>
          ))}
        </ol>
      </section>
      <Button variant="danger-soft" size="lg" onClick={onEnd}>
        <LogOut aria-hidden="true" />
        Cancel this chat
      </Button>
    </div>
  );
}

export { WaitingDetails };
