import type { Slide } from "../content/schema.ts";

/** A top 5 laid out as a stack of photos takes different steps, so it counts as its own kind. */
export type SlideKind = Slide["type"] | "stack";

export const kindOf = (slide: Slide): SlideKind =>
  slide.type === "top5" && slide.layout === "stack" ? "stack" : slide.type;

/**
 * setup:     waiting, nothing given away yet
 * revealing: the reveal animation is running
 * done:      everything is shown, "next" leaves the slide
 */
export type Phase = "setup" | "revealing" | "done";

export type EngineState = {
  index: number;
  phase: Phase;
  /** Places shown so far on a top 5, or photos slid away on a stack. 0 everywhere else. */
  step: number;
  /** Goes up every time a slide is entered, so returning to one starts it fresh. */
  visit: number;
  /** When the slide last changed step. "next" is ignored for GUARD_MS after it. */
  changedAt: number;
};

export type EngineEvent = {
  type:
    | "next" // presenter's click or key
    | "back"
    | "skip" // leaves the slide whatever its phase
    | "reveal" // a game starts its own reveal
    | "finish" // a reveal animation ended
    | "ended" // a fullscreen video played to its end
    | "restart";
  now: number;
};

export const GUARD_MS = 400;

/** Number five up to number one, then the full list. */
export const TOP5_STEPS = 6;
/** Five photos slid away. The last one gives way to the pile and the list. */
export const STACK_STEPS = 5;
const STEPS: Partial<Record<SlideKind, number>> = { top5: TOP5_STEPS, stack: STACK_STEPS };

const TAP_TO_REVEAL: SlideKind[] = ["stat", "race", "vs", "top5", "stack"];
export const GAMES: SlideKind[] = ["guess", "break", "scratch"];

const enter = (slides: SlideKind[], index: number, visit: number, now: number): EngineState => {
  const waits = TAP_TO_REVEAL.includes(slides[index]) || GAMES.includes(slides[index]);
  return { index, phase: waits ? "setup" : "done", step: 0, visit, changedAt: now };
};

export const initialState = (slides: SlideKind[]) => enter(slides, 0, 0, -Infinity);

export function reducer(state: EngineState, event: EngineEvent, slides: SlideKind[]): EngineState {
  const { now } = event;
  const steps = STEPS[slides[state.index]];
  const visit = state.visit + 1;
  const forward = () => (state.index < slides.length - 1 ? enter(slides, state.index + 1, visit, now) : state);

  switch (event.type) {
    case "next":
      if (now - state.changedAt < GUARD_MS) return state;
      if (state.phase === "done") return forward();
      if (GAMES.includes(slides[state.index])) return state;
      if (steps) {
        const step = state.step + 1;
        return { ...state, step, phase: step < steps ? "revealing" : "done", changedAt: now };
      }
      return { ...state, phase: state.phase === "setup" ? "revealing" : "done", changedAt: now };
    case "back":
      return state.index > 0 ? enter(slides, state.index - 1, visit, now) : state;
    case "skip":
      return forward();
    case "reveal":
      return state.phase === "setup" ? { ...state, phase: "revealing", changedAt: now } : state;
    case "finish":
      return state.phase === "revealing" ? { ...state, phase: "done", changedAt: now } : state;
    case "ended":
      return slides[state.index] === "video" ? forward() : state;
    case "restart":
      return enter(slides, 0, visit, now);
  }
}
