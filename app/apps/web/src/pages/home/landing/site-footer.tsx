import { AppMark } from "@/components/blocks/app-mark";
import { Text } from "@/components/elements/text";
import { links } from "@/configs/links";

const FOOTER_LINKS = [
  { label: "GitHub", href: links.github },
  { label: "Aryan Thakur", href: links.portfolio },
  { label: "MIT licence", href: links.license },
];

/** The last line of the landing: the name and where to go next. */
function SiteFooter() {
  return (
    <footer className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
      <span className="flex items-center gap-2">
        <AppMark />
        <Text variant="label">Whisper Room</Text>
      </span>
      <nav aria-label="Footer" className="flex flex-wrap gap-5">
        {FOOTER_LINKS.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="focus-ring rounded text-body-sm text-ink-muted hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>
    </footer>
  );
}

export { SiteFooter };
