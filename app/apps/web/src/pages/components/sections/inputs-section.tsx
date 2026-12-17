import { Field } from "@/components/blocks/field";
import { SegmentedControl, SegmentedControlItem } from "@/components/blocks/segmented-control";
import { Input } from "@/components/elements/input";
import { GallerySection, Specimen } from "../gallery-section";

const LIFETIMES = ["1", "6", "12", "24"];

function InputsSection() {
  return (
    <GallerySection
      id="inputs"
      title="Inputs"
      description="Sunken fields; Field adds the label and help text."
    >
      <Specimen name="Input" className="max-w-sm">
        <Input placeholder="Guest" aria-label="Example input" />
        <Input placeholder="Disabled" aria-label="Disabled input" disabled />
      </Specimen>
      <Specimen name="Field" className="grid max-w-3xl items-start sm:grid-cols-2">
        <Field label="Your name" hint="Shown to the other person only.">
          <Input placeholder="Guest" />
        </Field>
        <Field label="Your name" error="Use 32 characters or fewer.">
          <Input defaultValue="A name that is far too long to fit" />
        </Field>
      </Specimen>
      <Specimen name="SegmentedControl" className="max-w-sm">
        <Field label="Chat lasts" hint="The chat ends for both of you when time runs out.">
          <SegmentedControl defaultValue="24" className="w-full">
            {LIFETIMES.map((hours) => (
              <SegmentedControlItem key={hours} value={hours}>
                {hours} h
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Field>
      </Specimen>
    </GallerySection>
  );
}

export { InputsSection };
