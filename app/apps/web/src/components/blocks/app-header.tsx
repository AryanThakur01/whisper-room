import { Text } from "@/components/elements/text";
import { AppMark } from "./app-mark";

/** The logo bar for screens outside the app shell, such as the second-tab notice. */
function AppHeader() {
  return (
    <header
      data-slot="app-header"
      className="flex h-16 shrink-0 items-center gap-2.5 border-b border-line px-5"
    >
      <AppMark />
      <Text variant="label-lg" as="span" className="font-extrabold">
        Whisper Room
      </Text>
    </header>
  );
}

export { AppHeader };
