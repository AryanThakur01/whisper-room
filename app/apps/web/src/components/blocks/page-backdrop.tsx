import type { CSSProperties } from "react";
import { cn } from "@/utils/cn";

type ClayShape = {
  colour: string;
  shape: "sphere" | "blob";
  place: string;
  delay: string;
};

// Placement on a phone first; sm: and lg: spread the shapes out on wider screens.
const SHAPES: ClayShape[] = [
  {
    colour: "var(--blob-1)",
    shape: "blob",
    place: "-top-28 -left-28 size-48 lg:-top-20 lg:-left-24 lg:size-80",
    delay: "0s",
  },
  {
    colour: "var(--blob-3)",
    shape: "sphere",
    place: "top-24 right-6 size-12 lg:top-32 lg:right-[18%] lg:size-16",
    delay: "-3s",
  },
  {
    colour: "var(--blob-2)",
    shape: "blob",
    place: "-right-32 -bottom-32 size-56 lg:-right-24 lg:-bottom-20 lg:size-96",
    delay: "-5s",
  },
  {
    colour: "var(--blob-1)",
    shape: "sphere",
    place: "bottom-24 left-6 size-10 lg:bottom-32 lg:left-[16%] lg:size-14",
    delay: "-1.5s",
  },
  {
    colour: "var(--blob-3)",
    shape: "blob",
    place: "hidden lg:block top-1/2 -left-20 size-40",
    delay: "-7s",
  },
  {
    colour: "var(--blob-2)",
    shape: "sphere",
    place: "hidden sm:block top-[18%] left-[12%] size-7",
    delay: "-4s",
  },
];

const SHAPE_RADIUS = {
  sphere: "50%",
  blob: "62% 38% 46% 54% / 55% 44% 56% 45%",
};

/** Lit like modelling clay: a soft highlight top left, a deeper tone and an inner shade bottom right. */
function clayStyle({ colour, shape, delay }: ClayShape): CSSProperties {
  const light = `color-mix(in oklab, ${colour} 45%, white)`;
  const deep = `color-mix(in oklab, ${colour} 82%, var(--accent))`;
  return {
    borderRadius: SHAPE_RADIUS[shape],
    background: `radial-gradient(circle at 32% 28%, ${light}, ${colour} 48%, ${deep})`,
    boxShadow: `inset -10px -14px 26px color-mix(in oklab, ${deep} 60%, transparent), 0 24px 48px var(--drop)`,
    animationDelay: delay,
  };
}

/** Floating 3D clay shapes behind the page; themes set --scene-opacity to 0 to hide them. */
function PageBackdrop({ className }: { className?: string }) {
  const classes = cn(
    "pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-(--scene-opacity)",
    className,
  );
  return (
    <div data-slot="page-backdrop" aria-hidden="true" className={classes}>
      {SHAPES.map((shape) => (
        <div
          key={`${shape.place}${shape.delay}`}
          style={clayStyle(shape)}
          className={cn("absolute animate-float motion-reduce:animate-none", shape.place)}
        />
      ))}
    </div>
  );
}

export { PageBackdrop };
