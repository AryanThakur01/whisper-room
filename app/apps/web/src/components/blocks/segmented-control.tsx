import type { ComponentProps } from "react";
import * as RadioGroup from "@radix-ui/react-radio-group";
import { cn } from "@/utils/cn";

/** Pick one of a few options, e.g. how long a chat lasts; arrow keys move between them. */
function SegmentedControl({ className, ...props }: ComponentProps<typeof RadioGroup.Root>) {
  const classes = cn(
    "grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-surface-muted p-1 shadow-sunken",
    className,
  );
  return (
    <RadioGroup.Root
      data-slot="segmented-control"
      orientation="horizontal"
      className={classes}
      {...props}
    />
  );
}

function SegmentedControlItem({ className, ...props }: ComponentProps<typeof RadioGroup.Item>) {
  const classes = cn(
    "focus-ring clay-motion inline-flex h-10 cursor-pointer items-center justify-center gap-2",
    "rounded-full px-4 text-label text-ink-muted tabular-nums hover:text-ink [&_svg]:size-4",
    "data-[state=checked]:bg-surface data-[state=checked]:text-accent data-[state=checked]:shadow-raised-xs",
    className,
  );
  return <RadioGroup.Item data-slot="segmented-control-item" className={classes} {...props} />;
}

export { SegmentedControl, SegmentedControlItem };
