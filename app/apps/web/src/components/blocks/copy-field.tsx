import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/elements/button";
import { cn } from "@/utils/cn";

const COPIED_FOR_MS = 2000;

type CopyFieldProps = {
  label: string;
  value: string;
  className?: string;
};

/** A sunken read-only pill with a Copy button, for links and codes. */
function CopyField({ label, value, className }: CopyFieldProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
  };

  // Phones: link pill above a full-width button. Wider screens: one pill with the button inside.
  const classes = cn(
    "flex w-full flex-col gap-3",
    "sm:flex-row sm:items-center sm:gap-2 sm:rounded-full sm:bg-surface sm:py-2 sm:pr-2 sm:pl-5 sm:shadow-sunken",
    className,
  );
  const field = cn(
    "focus-ring h-12 w-full min-w-0 truncate rounded-full bg-surface px-5 font-mono text-code-sm text-ink shadow-sunken outline-none",
    "sm:h-auto sm:flex-1 sm:rounded-none sm:bg-transparent sm:px-0 sm:shadow-none",
  );
  return (
    <div data-slot="copy-field" className={classes}>
      <input
        readOnly
        aria-label={label}
        value={value}
        onFocus={(event) => event.target.select()}
        className={field}
      />
      <Button size="sm" onClick={copy} className="h-12 w-full rounded-full sm:h-10 sm:w-auto">
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

export { CopyField };
