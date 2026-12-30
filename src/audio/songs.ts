import type { Slide } from "../content/schema.ts";
import { kindOf, type EngineState } from "../engine/state.ts";

export type Song = {
  src: string | null;
  /** Silent for now, and carries on from the same spot afterwards. */
  held: boolean;
};

/**
 * The song for this moment: the slide's own, or else the one the room voted for, up to the vote's last slide.
 * It starts as soon as it is chosen, and makes way for the moments of a grid.
 */
export function songFor(slides: Slide[], { index, phase, step }: Pick<EngineState, "index" | "phase" | "step">, chosen: string | null): Song {
  const slide = slides[index];
  const held = kindOf(slide) === "grid" && step > 0;
  if (slide.type === "vote") return { src: phase === "setup" ? (slide.music ?? null) : chosen, held };
  const covered = slides.some(
    (vote, i) => vote.type === "vote" && i < index && index <= slides.findIndex(({ id }) => id === vote.playUntil),
  );
  return { src: slide.music ?? (covered ? chosen : null), held };
}
