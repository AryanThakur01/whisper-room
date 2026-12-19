import { ExternalLink } from "lucide-react";
import { GitHubMark } from "@/components/blocks/navbar";
import { Button } from "@/components/elements/button";
import { Text } from "@/components/elements/text";
import { links } from "@/configs/links";

/** The dark call to read the code, and who built it. */
function OpenSource() {
  return (
    <section
      aria-labelledby="open-source-title"
      className="flex flex-col gap-6 rounded-[24px] bg-[#1c1733] p-7 text-white shadow-raised sm:p-10 lg:flex-row lg:items-center"
    >
      <div className="flex flex-1 flex-col gap-2">
        <Text id="open-source-title" variant="heading" as="h2" tone="inherit">
          Don't trust it. Read it.
        </Text>
        <Text tone="inherit" className="max-w-xl text-white/80">
          Every line is on GitHub under the MIT licence: the protocol, the relay and this app, with
          the tests that keep them honest.
        </Text>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Button asChild size="lg" variant="secondary" className="bg-white text-[#17142a]">
          <a href={links.github} target="_blank" rel="noreferrer">
            <GitHubMark />
            View on GitHub
          </a>
        </Button>
        <Button
          asChild
          size="lg"
          variant="ghost"
          className="text-white ring-1 ring-white/25 hover:bg-white/10 hover:text-white"
        >
          <a href={links.portfolio} target="_blank" rel="noreferrer">
            Built by Aryan Thakur
            <ExternalLink aria-hidden="true" />
          </a>
        </Button>
      </div>
    </section>
  );
}

export { OpenSource };
