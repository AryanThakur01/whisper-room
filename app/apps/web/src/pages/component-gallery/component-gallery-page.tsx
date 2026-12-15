import { AppearanceSwitcher } from "@/components/blocks/appearance-switcher";
import { PageBackdrop } from "@/components/blocks/page-backdrop";
import { Chip } from "@/components/elements/chip";
import { Text } from "@/components/elements/text";
import { ActionsSection } from "./sections/actions-section";
import { InputsSection } from "./sections/inputs-section";
import { OverlaysSection } from "./sections/overlays-section";
import { StatusSection } from "./sections/status-section";
import { SurfacesSection } from "./sections/surfaces-section";
import { TypographySection } from "./sections/typography-section";

const CATEGORIES = [
  { id: "typography", label: "Typography" },
  { id: "actions", label: "Actions" },
  { id: "surfaces", label: "Surfaces" },
  { id: "inputs", label: "Inputs" },
  { id: "status", label: "Status" },
  { id: "overlays", label: "Overlays" },
];

/** Every component in every variant, for the current theme and mode. */
function ComponentGalleryPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:px-8">
      <PageBackdrop />
      <header className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Text variant="display">Components</Text>
          <Text variant="body-lg" tone="muted">
            The Whisper Room component library. Switch theme and mode to see every variant.
          </Text>
        </div>
        <AppearanceSwitcher />
        <nav aria-label="Categories" className="flex flex-wrap gap-2">
          {CATEGORIES.map(({ id, label }) => (
            <Chip key={id} asChild size="sm">
              <a href={`#${id}`} className="focus-ring">
                {label}
              </a>
            </Chip>
          ))}
        </nav>
      </header>
      <TypographySection />
      <ActionsSection />
      <SurfacesSection />
      <InputsSection />
      <StatusSection />
      <OverlaysSection />
    </div>
  );
}

export { ComponentGalleryPage };
