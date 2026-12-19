import { SegmentedControl, SegmentedControlItem } from "@/components/blocks/segmented-control";

type LifetimePickerProps = {
  optionsHours: number[];
  hours: number;
  onChange: (hours: number) => void;
};

/** One pill per lifetime the relay offers; the line under Start says what the choice means. */
function LifetimePicker({ optionsHours, hours, onChange }: LifetimePickerProps) {
  return (
    <SegmentedControl
      aria-label="Chat lasts"
      value={String(hours)}
      onValueChange={(value) => onChange(Number(value))}
      className="w-full"
    >
      {optionsHours.map((option) => (
        <SegmentedControlItem key={option} value={String(option)}>
          {option} h
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export { LifetimePicker };
