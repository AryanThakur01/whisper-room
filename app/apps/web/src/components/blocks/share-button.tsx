import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";

type ShareButtonProps = { link: string };

/** The phone's own share sheet (B28); hidden where the browser has none, Copy covers those. */
function ShareButton({ link }: ShareButtonProps) {
  const [failed, setFailed] = useState(false);
  const data = { title: "Whisper Room", text: "Join my private chat", url: link };
  const canShare = typeof navigator.share === "function" && navigator.canShare?.(data) !== false;
  if (!canShare) return null;

  const share = async () => {
    setFailed(false);
    try {
      await navigator.share(data);
    } catch (error) {
      // Closing the sheet is a choice, not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <Button variant="secondary" fullWidth onClick={share}>
        <Share2 aria-hidden="true" />
        Share
      </Button>
      {failed && (
        <Text role="alert" variant="body-sm" tone="danger">
          Couldn't share. Copy the link instead.
        </Text>
      )}
    </div>
  );
}

export { ShareButton };
