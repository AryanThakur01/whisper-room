import type { ReactNode } from "react";
import { Text } from "@/components/elements/text";
import { cn } from "@/utils/cn";

type GallerySectionProps = {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
};

/** One category on the components page. */
function GallerySection({ id, title, description, children }: GallerySectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-8 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Text id={`${id}-title`} variant="headline" as="h2">
          {title}
        </Text>
        <Text tone="muted">{description}</Text>
      </div>
      <div className="flex flex-col gap-8">{children}</div>
    </section>
  );
}

type SpecimenProps = {
  name: string;
  className?: string;
  children: ReactNode;
};

/** A labelled row of examples, named after the props that produce them. */
function Specimen({ name, className, children }: SpecimenProps) {
  return (
    <div className="flex flex-col gap-3">
      <Text variant="code-sm" tone="muted">
        {name}
      </Text>
      <div className={cn("flex flex-wrap items-center gap-4", className)}>{children}</div>
    </div>
  );
}

export { GallerySection, Specimen };
