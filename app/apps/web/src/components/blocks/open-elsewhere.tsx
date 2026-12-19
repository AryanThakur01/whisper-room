import { AppHeader } from "./app-header";
import { Hero } from "./hero";
import { StageLayout } from "./stage-layout";

/** Shown in a second tab: only one tab may hold this browser's chats at a time. */
function OpenElsewhere() {
  return (
    <div className="flex min-h-svh flex-col bg-canvas">
      <AppHeader />
      <StageLayout>
        <Hero
          title="Whisper Room is open in another tab"
          description="Your chats can only be open in one tab at a time. Use that tab, or close it and reload this one."
        />
      </StageLayout>
    </div>
  );
}

export { OpenElsewhere };
