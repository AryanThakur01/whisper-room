import { Button } from "@/components/elements/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/blocks/dialog";
import { GallerySection, Specimen } from "../gallery-section";

function OverlaysSection() {
  return (
    <GallerySection
      id="overlays"
      title="Overlays"
      description="Popups that keep focus until they close."
    >
      <Specimen name="Dialog">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="danger">End chat</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>End this chat?</DialogTitle>
              <DialogDescription>
                Messages disappear for both of you. This can't be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="secondary">Keep chatting</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="danger">End chat</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Specimen>
    </GallerySection>
  );
}

export { OverlaysSection };
