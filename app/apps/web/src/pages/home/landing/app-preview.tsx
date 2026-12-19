import { Lock, RefreshCw } from "lucide-react";
import { Text } from "@/components/elements/text";

const CHATS = ["Maya", "Ravi", "Guest"];
const LINES = [
  { me: false, text: "Is this link only for me?" },
  { me: true, text: "Only you. It locks once you join." },
  { me: false, text: "And tomorrow it's gone?" },
  { me: true, text: "Keys and all, for both of us." },
];

/** A small picture of the app beside the hero; decoration only. */
function AppPreview() {
  return (
    <div aria-hidden="true" className="relative hidden xl:block">
      <div className="overflow-hidden rounded-[22px] bg-surface shadow-raised">
        <div className="flex h-10 items-center gap-1.5 border-b border-line px-4">
          {[0, 1, 2].map((dot) => (
            <span key={dot} className="size-2.5 rounded-full bg-surface-disabled" />
          ))}
        </div>
        <div className="flex min-h-80">
          <div className="flex w-36 flex-col gap-1.5 border-e border-line bg-surface-muted/50 p-2.5">
            {CHATS.map((name, index) => (
              <div
                key={name}
                className={
                  index === 0
                    ? "flex items-center gap-2 rounded-tile bg-tint-lavender p-2"
                    : "flex items-center gap-2 p-2"
                }
              >
                <span className="accent-fill grid size-6 place-items-center rounded-md bg-accent text-label-sm text-on-accent">
                  {name.charAt(0)}
                </span>
                <Text variant="label-sm">{name}</Text>
              </div>
            ))}
          </div>
          <div className="flex flex-1 flex-col gap-2.5 p-4">
            <span className="flex items-center gap-1.5 self-center rounded-full bg-tint-mint px-2.5 py-1 text-label-sm text-success">
              <Lock className="size-3" />
              End to end encrypted
            </span>
            {LINES.map(({ me, text }) => (
              <span
                key={text}
                className={
                  me
                    ? "accent-fill max-w-[80%] self-end rounded-bubble rounded-br-md bg-accent px-3 py-2 text-body-sm text-on-accent"
                    : "max-w-[80%] self-start rounded-bubble rounded-bl-md bg-surface-muted px-3 py-2 text-body-sm"
                }
              >
                {text}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-6 flex items-center gap-2.5 rounded-card bg-surface p-3 shadow-raised">
        <span className="grid size-9 place-items-center rounded-tile bg-tint-lavender text-accent">
          <RefreshCw className="size-4" />
        </span>
        <span>
          <Text variant="label-sm" className="block">
            New key per message
          </Text>
          <Text variant="label-sm" tone="muted" className="block">
            Double Ratchet
          </Text>
        </span>
      </div>
    </div>
  );
}

export { AppPreview };
