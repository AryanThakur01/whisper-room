import { Button } from "@/components/elements/button";
import { Hero } from "@/components/blocks/hero";

const ACTION = "w-full sm:w-auto sm:min-w-72";

type DeadEndProps = {
  title: string;
  description: string;
};

/** A screen with nothing to continue, always with a way forward: start your own chat. */
function DeadEnd({ title, description }: DeadEndProps) {
  return (
    <>
      <Hero title={title} description={description} />
      <Button asChild size="xl" className={ACTION}>
        <a href="/">Start your own chat</a>
      </Button>
    </>
  );
}

export { DeadEnd };
