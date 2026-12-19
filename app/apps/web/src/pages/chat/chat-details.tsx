import { useMemo } from "react";
import { LogOut } from "lucide-react";
import { TimeRing } from "@/components/blocks/time-ring";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import type { Clock } from "@/hooks/use-countdown";
import type { ChatSession } from "@/services/chat/chat-sessions";
import { ChatSummary } from "@/services/chat/chat-summary";
import { endsLabel } from "@/utils/ends-label";
import { timeLeft } from "@/utils/time-left";

const FACTS = [
  {
    title: "New key every message",
    text: "Double Ratchet: used keys are deleted, so past messages stay safe.",
  },
  {
    title: "Server sees only ciphertext",
    text: "The relay holds sealed envelopes until they are delivered.",
  },
  { title: "Kept on this device", text: "Encrypted in this browser, wiped when the chat ends." },
];

type ChatDetailsProps = {
  session: ChatSession;
  remaining: number;
  clock: Clock;
  onVerify: () => void;
  onEnd: () => void;
};

/** The open chat's details beside it on wide screens: time left, the safety code, protection, End chat. */
function ChatDetails({ session, remaining, clock, onVerify, onEnd }: ChatDetailsProps) {
  const now = clock.now();
  const { shareLeft } = ChatSummary.of(session, now);
  // Hashing both keys is cheap but needless every second; the code only changes once the ratchet exists.
  const code = useMemo(() => session.channel.safetyCode?.() ?? null, [session.channel]);

  return (
    <div className="flex w-73 shrink-0 flex-col gap-4 overflow-auto">
      <section
        aria-labelledby="time-left"
        className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-raised"
      >
        <Text
          id="time-left"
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
              {timeLeft(remaining)}
            </Text>
            <Text variant="body-sm" tone="muted">
              {endsLabel(session.expiresAt, now)}, for both of you
            </Text>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="safety-code"
        className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-raised"
      >
        <Text
          id="safety-code"
          variant="label-sm"
          tone="muted"
          as="h2"
          className="uppercase tracking-wider"
        >
          Safety code
        </Text>
        {code ? (
          <ol
            aria-label="Safety code, first half"
            className="grid grid-cols-3 gap-x-2 gap-y-1.5 rounded-tile bg-surface-muted p-3 shadow-sunken"
          >
            {code.slice(0, 6).map((group, index) => (
              <Text key={index} as="li" variant="code-sm" align="center" numeric>
                {group}
              </Text>
            ))}
          </ol>
        ) : (
          <Text variant="body-sm" tone="muted">
            Ready once the first message arrives.
          </Text>
        )}
        <Text variant="body-sm" tone="muted">
          Same numbers on their screen? Then nobody is in between.
        </Text>
        <Button variant="secondary" size="md" onClick={onVerify}>
          Compare full code
        </Button>
      </section>

      <section
        aria-labelledby="protection"
        className="flex flex-col gap-3 rounded-card bg-surface p-4 shadow-raised"
      >
        <Text
          id="protection"
          variant="label-sm"
          tone="muted"
          as="h2"
          className="uppercase tracking-wider"
        >
          Protection
        </Text>
        <ul className="flex flex-col gap-3">
          {FACTS.map(({ title, text }) => (
            <li key={title}>
              <Text variant="label">{title}</Text>
              <Text variant="body-sm" tone="muted">
                {text}
              </Text>
            </li>
          ))}
        </ul>
      </section>

      <Button variant="danger-soft" size="lg" onClick={onEnd}>
        <LogOut aria-hidden="true" />
        End chat for both
      </Button>
    </div>
  );
}

export { ChatDetails };
