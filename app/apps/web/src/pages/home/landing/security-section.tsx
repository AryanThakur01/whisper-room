import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";
import { Section } from "./section";

const CHAIN = [
  { key: "K1", note: "deleted" },
  { key: "K2", note: "deleted" },
  { key: "K3", note: "deleted" },
  { key: "K4", note: "this message", now: true },
  { key: "K5", note: "next" },
];

const card = "flex flex-col gap-4 rounded-card bg-surface p-5 shadow-raised";

/** The Signal Protocol explained: X3DH, the Double Ratchet, and what the relay can see. */
function SecuritySection() {
  return (
    <Section
      id="security"
      eyebrow="Security, explained"
      title="The same protocol as Signal, built from scratch."
    >
      <Text tone="muted" className="max-w-3xl">
        Whisper Room uses the Signal Protocol: X3DH to agree on a secret, then the Double Ratchet to
        turn it into a fresh key for every message. Both are written by hand on top of libsodium,
        and every rule is covered by tests. The relay in the middle only passes sealed envelopes
        along; it can't read them, and forgets them once they're delivered.
      </Text>
      <div className="grid gap-4 lg:grid-cols-2">
        <article className={cn(card, "lg:col-span-2")}>
          <Heading step="1 · X3DH" title="Agree on a secret without ever sending it" />
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr_1.1fr] sm:items-stretch">
            <KeyBox
              owner="Your browser"
              keys={["identity key", "signed prekey", "one-time prekey"]}
            />
            <div className="flex flex-col items-center justify-center gap-1.5 px-2 text-center">
              <Text variant="label-sm" className="text-accent">
                4 Diffie-Hellman exchanges
              </Text>
              {[0, 1, 2, 3].map((line) => (
                <span
                  key={line}
                  aria-hidden="true"
                  className="h-0.5 w-24 border-t-2 border-dashed border-accent"
                />
              ))}
              <Text variant="label-sm" tone="muted">
                only public halves travel
              </Text>
            </div>
            <KeyBox owner="Their browser" keys={["identity key", "ephemeral key"]} />
            <div className="accent-fill flex flex-col justify-center gap-1 rounded-tile bg-accent p-4 text-on-accent shadow-solid">
              <Text variant="label" tone="inherit">
                Same secret on both sides
              </Text>
              <Text variant="body-sm" tone="inherit" className="opacity-90">
                Computed in each browser. The server never sees it.
              </Text>
            </div>
          </div>
        </article>

        <article className={cn(card, "lg:col-span-2")}>
          <Heading
            step="2 · Double Ratchet"
            title="A new key for every message, old keys destroyed"
          />
          <ol aria-label="Message keys" className="grid grid-cols-5 gap-2">
            {CHAIN.map(({ key, note, now }) => (
              <li
                key={key}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-tile px-1 py-3 text-center",
                  now
                    ? "accent-fill bg-accent text-on-accent shadow-solid"
                    : note === "deleted"
                      ? "bg-surface-muted text-ink-muted line-through"
                      : "bg-surface text-ink shadow-raised-xs",
                )}
              >
                <Text variant="code-sm" tone="inherit">
                  {key}
                </Text>
                <Text variant="label-sm" tone="inherit">
                  {note}
                </Text>
              </li>
            ))}
          </ol>
          <Text variant="body-sm" tone="muted">
            Each key opens one message and is then deleted. When the other person replies, fresh
            randomness is mixed in, so the chain restarts somewhere an attacker can't follow.
          </Text>
        </article>

        <article className={card}>
          <Text variant="title" as="h3">
            Forward secrecy
          </Text>
          <Text variant="body-sm" tone="muted">
            Stealing today's keys can't unlock yesterday's messages: those keys no longer exist.
          </Text>
        </article>
        <article className={card}>
          <Text variant="title" as="h3">
            Self-healing
          </Text>
          <Text variant="body-sm" tone="muted">
            Even if a key leaks, the next reply brings new randomness and locks the intruder out
            again.
          </Text>
        </article>

        <article className={cn(card, "grid gap-6 sm:grid-cols-2 lg:col-span-2")}>
          <Visibility
            label="The relay can see"
            tone="text-success"
            items={[
              "a random chat id and when it expires",
              "your public keys",
              "sealed envelopes, until delivered",
            ]}
          />
          <Visibility
            label="It never sees"
            tone="text-danger"
            items={[
              "your messages or names",
              "private keys",
              "the fingerprint after # in the link",
            ]}
          />
        </article>
      </div>
    </Section>
  );
}

function Heading({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Text variant="label-sm" className="uppercase tracking-widest text-accent">
        {step}
      </Text>
      <Text variant="title" as="h3">
        {title}
      </Text>
    </div>
  );
}

function KeyBox({ owner, keys }: { owner: string; keys: string[] }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-tile bg-surface-muted p-4 shadow-sunken">
      <Text variant="label">{owner}</Text>
      {keys.map((key) => (
        <Text key={key} variant="code-sm" tone="muted">
          {key}
        </Text>
      ))}
    </div>
  );
}

function Visibility({ label, tone, items }: { label: string; tone: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <Text variant="label-sm" className={cn("uppercase tracking-widest", tone)}>
        {label}
      </Text>
      <ul className="flex list-disc flex-col gap-1 ps-5">
        {items.map((item) => (
          <Text key={item} as="li" variant="body-sm">
            {item}
          </Text>
        ))}
      </ul>
    </div>
  );
}

export { SecuritySection };
