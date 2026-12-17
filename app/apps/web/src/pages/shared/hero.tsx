import type { ReactNode } from "react";
import { AppMark } from "@/components/blocks/app-mark";
import { Text } from "@/components/elements/text";

type HeroProps = {
  title: ReactNode;
  description: string;
};

/** The top of every screen: the floating app icon, a big headline and one line of context. */
function Hero({ title, description }: HeroProps) {
  return (
    <div className="flex flex-col items-center gap-5">
      <AppMark
        size="lg"
        className="animate-float [animation-duration:6s] motion-reduce:animate-none"
      />
      <div className="flex flex-col items-center gap-3">
        <Text variant="hero" wrap="balance">
          {title}
        </Text>
        <Text variant="body-lg" tone="muted" wrap="pretty" className="max-w-md">
          {description}
        </Text>
      </div>
    </div>
  );
}

/** The coloured part of a headline, filled like the clay buttons. */
function Highlight({ children }: { children: ReactNode }) {
  return (
    <Text variant="inherit" tone="inherit" className="accent-fill bg-clip-text text-transparent">
      {children}
    </Text>
  );
}

export { Hero, Highlight };
