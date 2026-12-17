import { Card } from "@/components/elements/card";
import { Text } from "@/components/elements/text";
import { ScreenIntro } from "@/pages/shared/screen-intro";

const STEPS = ["Start", "Share the link", "Talk"];

/** Home's left column: the pitch plus how it works in three steps. */
function HomeIntro() {
  return (
    <ScreenIntro
      title="Private chat from a link."
      description="End to end encrypted. No account. Nothing stored."
    >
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
    </ScreenIntro>
  );
}

export { HomeIntro };
