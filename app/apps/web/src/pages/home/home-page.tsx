import { PageBackdrop } from "@/components/blocks/page-backdrop";
import { Text } from "@/components/elements/text";

/** Placeholder until the Home screen is built (slice 1, step 4). */
function HomePage() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <PageBackdrop />
      <Text variant="display">Whisper Room</Text>
    </main>
  );
}

export { HomePage };
