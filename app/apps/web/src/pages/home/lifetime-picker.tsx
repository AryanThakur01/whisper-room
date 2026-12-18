import { Field } from "@/components/blocks/field";
import { SegmentedControl, SegmentedControlItem } from "@/components/blocks/segmented-control";

type LifetimePickerProps = {
  optionsHours: number[];
  hours: number;
  onChange: (hours: number) => void;
};

/** "Chat lasts": one pill per lifetime the relay offers. */
function LifetimePicker({ optionsHours, hours, onChange }: LifetimePickerProps) {
  return (
    <Field label="Chat lasts" className="w-full max-w-sm">
      <SegmentedControl value={String(hours)} onValueChange={(value) => onChange(Number(value))}>
        {optionsHours.map((option) => (
          <SegmentedControlItem key={option} value={String(option)}>
            {option} h
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </Field>
  );
}

export { LifetimePicker };
