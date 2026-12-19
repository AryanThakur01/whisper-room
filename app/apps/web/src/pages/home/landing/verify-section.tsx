import { ShieldCheck } from "lucide-react";
import { Text } from "@/components/elements/text";
import { Section } from "./section";

// An example only; each real chat's code comes from its two identity keys.
const EXAMPLE = [
  "40295",
  "84216",
  "88486",
  "22677",
  "92182",
  "17667",
  "65481",
  "43191",
  "35659",
  "95884",
  "23892",
  "42564",
];

/** How the safety code proves nobody is in between. */
function VerifySection() {
  return (
    <Section eyebrow="Verify" title="Check nobody is in the middle.">
      <div className="grid items-center gap-6 lg:grid-cols-2">
        <Text tone="muted">
          Both of you see the same 60 digit safety code, made from your two identity keys. Read it
          out on a call or compare it in person. If it matches, the chat is really between the two
          of you; if anyone had swapped a key, the numbers would differ.
        </Text>
        <figure className="flex flex-col gap-3 rounded-card bg-surface p-5 shadow-raised">
          <figcaption className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-tile bg-tint-mint text-success">
              <ShieldCheck aria-hidden="true" className="size-4" />
            </span>
            <Text variant="label">Example safety code</Text>
          </figcaption>
          <ol className="grid grid-cols-4 gap-2 rounded-tile bg-surface-muted p-4 shadow-sunken">
            {EXAMPLE.map((group) => (
              <Text key={group} as="li" variant="code" align="center" numeric>
                {group}
              </Text>
            ))}
          </ol>
        </figure>
      </div>
    </Section>
  );
}

export { VerifySection };
