import type { Slide } from "../content/schema.ts";

/** A top 5 with a layout of its own takes different steps, so it counts as its own kind. */
export type SlideKind = Slide["type"] | "stack" | "wordle" | "grid";

export const kindOf = (slide: Slide): SlideKind =>
  slide.type === "top5" ? (slide.layout ?? "top5") : slide.type;

/**
 * setup:     waiting, nothing given away yet
 * revealing: the reveal animation is running
 * done:      everything is shown, "next" leaves the slide
 */
export type Phase = "setup" | "revealing" | "done";

export type EngineState = {
  index: number;
  phase: Phase;
  /** Places shown so far on a top 5, or photos and cards slid away. 0 everywhere else. */
  step: number;
  /** Goes up every time a slide is entered, so returning to one starts it fresh. */
  visit: number;
  /** When the slide last changed step. "next" is ignored for GUARD_MS after it. */
  changedAt: number;
  /** Seconds the transition holds this slide back. 0 when it did not arrive by going forward. */
  lead: number;
};

export type EngineEvent = {
  type:
    | "next" // presenter's click or key
    | "back"
    | "skip" // leaves the slide whatever its phase
    | "reveal" // a game starts its own reveal
    | "finish" // a reveal animation ended
    | "ended" // a video played to its end
    | "restart"
    | "jump"; // straight to slide `to`, from the progress bars
  now: number;
  to?: number;
};

export const GUARD_MS = 400;

/** Number five up to number one, then the full list. */
export const TOP5_STEPS = 6;
/** Five photos slid away. The last one gives way to the pile and the list. */
export const STACK_STEPS = 5;
/** How long the photos take to fly in. "next" is ignored until the top one has landed. */
export const STACK_IN_MS = 1350;
/** Five rows of tiles, turned over one at a time. */
export const WORDLE_STEPS = 5;
/** Five moments, each found by the camera and shown full screen. */
export const GRID_STEPS = 5;
/** After the last moment the pictures scatter, and then the next slide comes by itself. */
export const GRID_SCATTER = GRID_STEPS + 1;
/** The pack opens, then eight cards are slid away. The last one gives way to the ranking. */
export const CARDS_STEPS = 9;
/** How long the sealed pack takes to spin in. "next" is ignored until it lands. */
export const PACK_IN_MS = 1700;
/** How long the pack takes to open. "next" is ignored until then, so no card is lost to a second press. */
export const PACK_MS = 1800;
/** How long the camera takes to reach a moment and zoom in. "next" is ignored until then, so none is missed. */
export const GRID_MS = 2500;
/** How long the grid takes to grow out of nothing. "next" is ignored until it fills the screen. */
export const GRID_OPEN_MS = 1500;
/** Each of the fifteen doors opens and closes again, apart from the last one, which ends the slide. */
export const CALENDAR_STEPS = 29;
/** How long a door takes to swing open and its video to fill the screen, and to shrink back. */
export const DOOR_OPEN_MS = 1200;
export const DOOR_SHUT_MS = 600;
/** How long the calendar takes to be hung up and numbered. "next" is ignored until then. */
export const CALENDAR_IN_MS = 3050;
/** How long the winner of a vs slide is shown at least. "next" is ignored until then. */
export const VS_WON_MS = 1000;
/** On odd steps the video of a door is open. */
export const doorIsOpen = (step: number) => step % 2 === 1;
const STEPS: Partial<Record<SlideKind, number>> = { top5: TOP5_STEPS, stack: STACK_STEPS, wordle: WORDLE_STEPS, grid: GRID_STEPS, cards: CARDS_STEPS };

/** When the video of one entry ends, the next entry follows. After the last one, only a grid moves on. */
const FOLLOWS_VIDEO: SlideKind[] = ["stack", "grid"];

const TAP_TO_REVEAL: SlideKind[] = ["stat", "race", "vs", "top5", "stack", "wordle", "grid", "cards", "calendar"];
export const GAMES: SlideKind[] = ["guess", "break", "scratch", "vote"];

/** Their reveal starts as soon as the slide opens. A press finishes it early. */
const REVEALS_ITSELF: SlideKind[] = ["bars"];

const guard = (kind: SlideKind, step: number, phase: Phase) => {
  if (kind === "vs" && phase === "done") return VS_WON_MS;
  if (kind === "stack" && step === 0) return STACK_IN_MS;
  if (kind === "cards" && step === 0) return PACK_IN_MS;
  if (kind === "cards" && step === 1) return PACK_MS;
  if (kind === "grid" && step === GRID_SCATTER) return GUARD_MS;
  if (kind === "grid") return step > 0 ? GRID_MS : GRID_OPEN_MS;
  if (kind === "calendar" && step === 0) return CALENDAR_IN_MS;
  if (kind === "calendar") return doorIsOpen(step) ? DOOR_OPEN_MS : DOOR_SHUT_MS;
  return GUARD_MS;
};

const enter = (slides: SlideKind[], index: number, visit: number, now: number, lead = 0): EngineState => {
  const waits = TAP_TO_REVEAL.includes(slides[index]) || GAMES.includes(slides[index]);
  const phase = REVEALS_ITSELF.includes(slides[index]) ? "revealing" : waits ? "setup" : "done";
  // Presses are only counted from the moment the slide itself starts.
  return { index, phase, step: 0, visit, changedAt: now + lead * 1000, lead };
};

export const initialState = (slides: SlideKind[]) => enter(slides, 0, 0, -Infinity);

/** `leads` holds, for each slide, how long the transition into it keeps it waiting. */
export function reducer(state: EngineState, event: EngineEvent, slides: SlideKind[], leads: number[] = []): EngineState {
  const { now } = event;
  const steps = STEPS[slides[state.index]];
  const visit = state.visit + 1;
  const forward = () => (state.index < slides.length - 1 ? enter(slides, state.index + 1, visit, now, leads[state.index + 1]) : state);
  /** A grid scatters its pictures first, unless it already is, or there is no slide to make way for. */
  const leave = (): EngineState =>
    slides[state.index] === "grid" && state.step < GRID_SCATTER && state.index < slides.length - 1
      ? { ...state, step: GRID_SCATTER, changedAt: now }
      : forward();
  const advance = (last: number): EngineState => {
    const step = state.step + 1;
    return { ...state, step, phase: step < last ? "revealing" : "done", changedAt: now };
  };

  const calendar = slides[state.index] === "calendar";
  const atDoor = calendar && doorIsOpen(state.step) && state.phase !== "done";

  switch (event.type) {
    case "next": {
      if (now - state.changedAt < guard(slides[state.index], state.step, state.phase)) return state;
      if (state.phase === "done") return leave();
      if (GAMES.includes(slides[state.index])) return state;
      if (steps) return advance(steps);
      if (calendar) return advance(CALENDAR_STEPS);
      return { ...state, phase: state.phase === "setup" ? "revealing" : "done", changedAt: now };
    }
    case "back":
      // Leaving would close every door again, so it only shuts the open one, even on a double press.
      if (calendar && state.step > 0 && now - state.changedAt < DOOR_SHUT_MS) return state;
      if (atDoor) return advance(CALENDAR_STEPS);
      return state.index > 0 ? enter(slides, state.index - 1, visit, now) : state;
    case "skip":
      return forward();
    case "jump":
      return event.to !== undefined && event.to in slides ? enter(slides, event.to, visit, now) : state;
    case "reveal":
      return state.phase === "setup" ? { ...state, phase: "revealing", changedAt: now } : state;
    case "finish":
      // The last door was opened before the others.
      if (calendar) return doorIsOpen(state.step) ? state : { ...state, step: CALENDAR_STEPS, phase: "done", changedAt: now };
      // The choice is made and shown, so there is nothing left to wait for.
      if (state.phase === "revealing" && slides[state.index] === "vote") return forward();
      if (slides[state.index] === "grid" && state.step === GRID_SCATTER) return forward();
      return state.phase === "revealing" ? { ...state, phase: "done", changedAt: now } : state;
    case "ended":
      if (slides[state.index] === "video" || (calendar && state.phase === "done")) return forward();
      if (atDoor) return now - state.changedAt < GUARD_MS ? state : advance(CALENDAR_STEPS);
      if (!steps || !FOLLOWS_VIDEO.includes(slides[state.index])) return state;
      if (now - state.changedAt < GUARD_MS) return state;
      if (state.phase === "done") return slides[state.index] === "grid" && state.step < GRID_SCATTER ? leave() : state;
      return advance(steps);
    case "restart":
      return enter(slides, 0, visit, now);
  }
}
