import { ArrowRight, Copy, Send, X } from "lucide-react";
import { Button } from "@/components/elements/button";
import { GallerySection, Specimen } from "../gallery-section";

const VARIANTS = ["primary", "secondary", "danger", "ghost"] as const;
const SIZES = ["sm", "md", "lg", "xl"] as const;

function ActionsSection() {
  return (
    <GallerySection
      id="actions"
      title="Actions"
      description="Buttons deepen their shadow on hover and squash when pressed."
    >
      <Specimen name="variant">
        {VARIANTS.map((variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        ))}
      </Specimen>
      <Specimen name="size">
        {SIZES.map((size) => (
          <Button key={size} size={size}>
            Size {size}
          </Button>
        ))}
        <Button size="icon" variant="secondary" aria-label="Close">
          <X />
        </Button>
        <Button size="icon" aria-label="Send">
          <Send />
        </Button>
      </Specimen>
      <Specimen name="with icon">
        <Button variant="secondary">
          <Copy />
          Copy link
        </Button>
        <Button>
          Join chat
          <ArrowRight />
        </Button>
      </Specimen>
      <Specimen name="disabled">
        <Button disabled>Start a chat</Button>
        <Button variant="secondary" disabled>
          Copy link
        </Button>
      </Specimen>
      <Specimen name="fullWidth" className="max-w-sm">
        <Button fullWidth size="lg">
          Start a chat
        </Button>
      </Specimen>
    </GallerySection>
  );
}

export { ActionsSection };
