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
  // One sunken row at every width; the ring shows on the row while the link is focused.
  const classes = cn(
    "flex w-full items-center gap-2 rounded-control bg-surface-muted py-1 ps-3.5 pe-1 shadow-sunken",
    "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
    className,
  );
  const field =
    "min-w-0 flex-1 truncate bg-transparent font-mono text-code-sm text-ink outline-none";
  return (
    <div data-slot="copy-field" className={classes}>
      <input
        readOnly
        aria-label={label}
        value={value}
        onFocus={(event) => event.target.select()}
        className={field}
      />
      <Button size="sm" onClick={copy}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

export { CopyField };
