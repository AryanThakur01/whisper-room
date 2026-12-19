import type { MouseEvent } from "react";
import {
  BookOpen,
  EllipsisVertical,
  ExternalLink,
  MessagesSquare,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { links } from "@/configs/links";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { useAppearance } from "@/hooks/use-appearance";
import { AppMark } from "./app-mark";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "./menu";

type Section = "how" | "security";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "how", label: "How it works" },
  { id: "security", label: "Security" },
];

type NavbarProps = {
  onHome: () => void;
  onChats: () => void;
  /** How many chats this browser holds, shown beside the Chats link. */
  chatCount: number;
  onSection: (section: Section) => void;
};

/** The bar on every screen: home, your chats, the explainer, the repo and light/dark; a ⋮ menu on phones. */
function Navbar({ onHome, onChats, chatCount, onSection }: NavbarProps) {
  const { mode, setMode } = useAppearance();
  const nextMode = mode === "dark" ? "light" : "dark";
  // Real links for the address bar and new tabs; a plain click stays inside the app.
  const follow = (go: () => void) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    go();
  };

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface/60 px-3 backdrop-blur-md sm:gap-6 sm:px-5">
      <a
        href="/"
        aria-label="Whisper Room home"
        onClick={follow(onHome)}
        className="focus-ring flex items-center gap-2.5 rounded-control"
      >
        <AppMark />
        <Text variant="label-lg" as="span" className="font-extrabold">
          Whisper Room
        </Text>
      </a>
      <nav aria-label="Main" className="hidden gap-1 md:flex">
        <a
          href="/chats"
          aria-label={`Chats, ${chatCount}`}
          onClick={follow(onChats)}
          className="focus-ring flex items-center gap-1.5 rounded-control px-3 py-2 text-label text-ink hover:bg-surface-muted"
        >
          Chats
          <span
            aria-hidden="true"
            className="rounded-full bg-tint-lavender px-1.5 text-label-sm text-accent"
          >
            {chatCount}
          </span>
        </a>
        {SECTIONS.map(({ id, label }) => (
          <a
            key={id}
            href={`/#${id}`}
            onClick={follow(() => onSection(id))}
            className="focus-ring rounded-control px-3 py-2 text-label text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="flex-1" />
      <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex">
        <a href={links.github} target="_blank" rel="noreferrer" aria-label="Source code on GitHub">
          <GitHubMark />
        </a>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Switch to ${nextMode} mode`}
        onClick={() => setMode(nextMode)}
      >
        {mode === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
      </Button>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Menu" className="md:hidden">
            <EllipsisVertical aria-hidden="true" />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={onChats}>
            <MessagesSquare aria-hidden="true" />
            Your chats ({chatCount})
          </MenuItem>
          <MenuSeparator />
          <MenuItem onSelect={() => onSection("how")}>
            <BookOpen aria-hidden="true" />
            How it works
          </MenuItem>
          <MenuItem onSelect={() => onSection("security")}>
            <ShieldCheck aria-hidden="true" />
            Security
          </MenuItem>
          <MenuSeparator />
          <MenuItem asChild>
            <a href={links.github} target="_blank" rel="noreferrer">
              <GitHubMark />
              Source code on GitHub
            </a>
          </MenuItem>
          <MenuItem asChild>
            <a href={links.portfolio} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" />
              Built by Aryan Thakur
            </a>
          </MenuItem>
        </MenuContent>
      </Menu>
    </header>
  );
}

/** GitHub's mark as a stroke icon; lucide no longer ships brand logos. */
function GitHubMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

export { GitHubMark, Navbar, type Section };
