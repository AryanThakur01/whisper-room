import { Text, type TextVariant } from "@/components/elements/text";
import { GallerySection, Specimen } from "../gallery-section";

const SAMPLES: [TextVariant, string][] = [
  ["hero", "Private chat."],
  ["display", "Private chat from a link."],
  ["headline", "Your chat is ready"],
  ["heading", "New Whisper Room"],
  ["title", "Whisper Room"],
  ["body-lg", "End to end encrypted. No account. Kept only on your device."],
  ["body", "The chat ends for both of you when time runs out."],
  ["body-sm", "Up to 24 hours."],
  ["label-lg", "Start a chat"],
  ["label", "Your name"],
  ["label-sm", "Online"],
  ["code", "4821 0937 5512"],
  ["code-sm", "whisperroom.app/chats/k7Qz2mPa"],
];

const TONES = ["default", "muted", "disabled", "accent", "danger"] as const;

function TypographySection() {
  return (
    <GallerySection
      id="typography"
      title="Typography"
      description="Every piece of text uses <Text>."
    >
      {SAMPLES.map(([variant, sample]) => (
        <Specimen key={variant} name={`variant="${variant}"`}>
          <Text variant={variant} as="p">
            {sample}
          </Text>
        </Specimen>
      ))}
      <Specimen name="tone">
        {TONES.map((tone) => (
          <Text key={tone} variant="label" tone={tone}>
            {tone}
          </Text>
        ))}
      </Specimen>
    </GallerySection>
  );
}

export { TypographySection };
