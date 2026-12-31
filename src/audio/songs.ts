import type { Slide } from "../content/schema.ts";
import { kindOf, type EngineState } from "../engine/state.ts";

/** "choosing" plays quietly while the room decides. "drop" is the chosen song taking over. */
export type Moment = "choosing" | "drop";

export type Song = {
  src: string | null;
  /** Silent for now, and carries on from the same spot afterwards. */
  held: boolean;
  moment?: Moment;
};

/**
 * The song for this moment: the slide's own, or else the one the room voted for, up to the vote's last slide.
 * Until then, the song of the slide before the vote carries on. The chosen one starts as soon as it is picked, and makes way for the moments of a grid.
 */
export function songFor(slides: Slide[], { index, phase, step }: Pick<EngineState, "index" | "phase" | "step">, chosen: string | null): Song {
  const slide = slides[index];
  const held = kindOf(slide) === "grid" && step > 0;
  if (slide.type === "vote") {
    return phase === "setup"
      ? { src: slide.music ?? slides[index - 1]?.music ?? null, held, moment: "choosing" }
      : { src: chosen, held, moment: "drop" };
  }
  const covered = slides.some(
    (vote, i) => vote.type === "vote" && i < index && index <= slides.findIndex(({ id }) => id === vote.playUntil),
  );
  return { src: slide.music ?? (covered ? chosen : null), held };
}
