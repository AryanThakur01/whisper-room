import { Text } from "@/components/elements/text";
import { Section } from "./section";

const STEPS = [
  {
    title: "Start a chat",
    text: "Your browser makes fresh keys and sends only the public half to the relay.",
  },
  {
    title: "Share the link",
    text: "Send it or show the QR code. The part after # carries a fingerprint the server never sees.",
  },
  {
    title: "Talk, then it ends",
    text: "Messages are encrypted before they leave your device. At the end, everything is erased.",
  },
];

/** Three steps, no sign-up. */
function HowItWorks() {
  return (
    <Section id="how" eyebrow="How it works" title="Three steps, no sign-up.">
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map(({ title, text }, index) => (
          <li
            key={title}
            className="flex flex-col gap-2.5 rounded-card bg-surface p-5 shadow-raised"
          >
            <span className="grid size-9 place-items-center rounded-tile bg-tint-lavender text-label text-accent">
              {index + 1}
            </span>
            <Text variant="title" as="h3">
              {title}
            </Text>
            <Text variant="body-sm" tone="muted">
              {text}
            </Text>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export { HowItWorks };
