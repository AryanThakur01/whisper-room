import { Text } from "@/components/elements/text";

const FACTS = [
  { title: "No accounts", text: "Nothing to sign up for. A chat is just a link." },
  { title: "End to end", text: "X3DH and the Double Ratchet: the Signal Protocol." },
  { title: "Ends on time", text: "1 to 24 hours, then erased for both of you." },
  { title: "Open source", text: "MIT licensed. Read the protocol and its tests." },
];

/** Four facts under the hero. */
function AtAGlance() {
  return (
    <ul aria-label="At a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {FACTS.map(({ title, text }) => (
        <li
          key={title}
          className="flex flex-col gap-1 rounded-tile bg-surface p-4 shadow-raised-sm"
        >
          <Text variant="label">{title}</Text>
          <Text variant="body-sm" tone="muted">
            {text}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export { AtAGlance };
