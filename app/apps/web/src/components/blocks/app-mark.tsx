import { Lock } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/utils/cn";

const appMarkVariants = cva(
  "accent-fill inline-grid shrink-0 place-items-center bg-accent text-on-accent shadow-solid",
  {
    variants: {
      size: {
        sm: "size-9 rounded-[11px] [&_svg]:size-[18px]",
        lg: "size-16 rounded-[22px] [&_svg]:size-7",
      },
    },
    defaultVariants: {
      size: "sm",
    },
  },
);

type AppMarkProps = VariantProps<typeof appMarkVariants> & { className?: string };

/** The Whisper Room app icon: a puffy clay padlock tile. */
function AppMark({ size, className }: AppMarkProps) {
  return (
    <span
      data-slot="app-mark"
      aria-hidden="true"
      className={cn(appMarkVariants({ size }), className)}
    >
      <Lock strokeWidth={2.5} />
    </span>
  );
}

export { AppMark };
