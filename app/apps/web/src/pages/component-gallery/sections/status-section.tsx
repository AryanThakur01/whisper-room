import { Lock } from "lucide-react";
import { Chip } from "@/components/elements/chip";
import { StatusDot } from "@/components/elements/status-dot";
import { Text } from "@/components/elements/text";
import { WaitingDots } from "@/components/elements/waiting-dots";
import { GallerySection, Specimen } from "../gallery-section";

const CHIP_TONES = ["surface", "lavender", "mint", "peach", "accent", "danger"] as const;

function StatusSection() {
  return (
    <GallerySection
      id="status"
      title="Status"
      description="Small signals: chips, presence and waiting."
    >
      <Specimen name="Chip tone">
        {CHIP_TONES.map((tone) => (
          <Chip key={tone} tone={tone}>
            {tone}
          </Chip>
        ))}
      </Specimen>
      <Specimen name="Chip with icon">
        <Chip tone="mint">
          <Lock aria-hidden="true" />
          End to end encrypted
        </Chip>
        <Chip tone="lavender" size="sm">
          size="sm"
        </Chip>
      </Specimen>
      <Specimen name="StatusDot">
        <span className="inline-flex items-center gap-2">
          <StatusDot status="online" />
          <Text variant="label-sm">Online</Text>
        </span>
        <span className="inline-flex items-center gap-2">
          <StatusDot status="offline" />
          <Text variant="label-sm" tone="muted">
            Offline
          </Text>
        </span>
      </Specimen>
      <Specimen name="WaitingDots">
        <WaitingDots label="Waiting for the other person" />
      </Specimen>
    </GallerySection>
  );
}

export { StatusSection };
