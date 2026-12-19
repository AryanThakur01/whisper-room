import type { ReactNode } from "react";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

type SectionProps = {
  id?: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  className?: string;
};

/** One landing section: a small coloured label, a heading, then its content. */
function Section({ id, eyebrow, title, children, className }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id ?? eyebrow}-title`}
      className={cn("flex scroll-mt-24 flex-col gap-6", className)}
    >
      <div className="flex flex-col gap-2">
        <Text variant="label-sm" className="uppercase tracking-widest text-accent">
          {eyebrow}
        </Text>
        <Text
          id={`${id ?? eyebrow}-title`}
          variant="headline"
          as="h2"
          wrap="balance"
          className="max-w-2xl"
        >
          {title}
        </Text>
      </div>
      {children}
    </section>
  );
}

export { Section };
