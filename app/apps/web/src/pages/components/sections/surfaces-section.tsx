import { Clock, Lock, Trash2 } from "lucide-react";
import { Button } from "@/components/elements/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/elements/card";
import { IconBadge } from "@/components/elements/icon-badge";
import { Text } from "@/components/elements/text";
import { GallerySection, Specimen } from "../gallery-section";

const FACTS = [
  { tone: "lavender", Icon: Lock, label: "No account needed" },
  { tone: "mint", Icon: Trash2, label: "Nothing is stored" },
  { tone: "peach", Icon: Clock, label: "Ends when time runs out" },
] as const;

function SurfacesSection() {
  return (
    <GallerySection
      id="surfaces"
      title="Surfaces"
      description="Raised clay cards and the smaller tiles."
    >
      <Specimen name='size="card"' className="items-stretch">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>New Whisper Room</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>Pick how long the chat lasts, then share the link.</CardDescription>
          </CardContent>
          <CardFooter>
            <Button fullWidth>Start a chat</Button>
          </CardFooter>
        </Card>
        <Card tone="muted" className="w-full max-w-xs">
          <CardTitle>tone="muted"</CardTitle>
          <CardDescription>For secondary panels.</CardDescription>
        </Card>
      </Specimen>
      <Specimen name='size="tile" tone=…' className="grid grid-cols-1 items-stretch sm:grid-cols-3">
        {FACTS.map(({ tone, Icon, label }) => (
          <Card key={tone} size="tile" tone={tone}>
            <IconBadge>
              <Icon />
            </IconBadge>
            <Text variant="label">{label}</Text>
          </Card>
        ))}
      </Specimen>
      <Specimen name="interactive">
        <Card size="tile" interactive className="w-64">
          <Text variant="label">Hover me</Text>
          <Text variant="body-sm" tone="muted">
            Lifts like the buttons.
          </Text>
        </Card>
      </Specimen>
    </GallerySection>
  );
}

export { SurfacesSection };
