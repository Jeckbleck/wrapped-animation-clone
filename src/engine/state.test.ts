import { describe, expect, it } from "vitest";
import { CALENDAR_IN_MS, CALENDAR_STEPS, DOOR_OPEN_MS, DOOR_SHUT_MS, GRID_MS, GRID_OPEN_MS, GRID_SCATTER, GUARD_MS, PACK_IN_MS, PACK_MS, STACK_IN_MS, TOP5_STEPS, VS_WON_MS, initialState, kindOf, reducer, type EngineState, type Phase, type SlideKind } from "./state.ts";

const run = (slides: SlideKind[]) => {
  let now = 0;
  let state: EngineState = initialState(slides);
  const send = (type: "next" | "back" | "skip" | "reveal" | "finish" | "ended" | "restart" | "jump", wait = GUARD_MS, to?: number) => {
    now += wait;
    state = reducer(state, { type, now, to }, slides);
    return [state.index, state.phase];
  };
  return { send, at: () => [state.index, state.phase], step: () => state.step };
};

describe("tap-to-reveal slides", () => {
  it("waits, reveals, finishes the animation, then moves on", () => {
    const s = run(["stat", "memory"]);
    expect(s.at()).toEqual([0, "setup"]);
    expect(s.send("next")).toEqual([0, "revealing"]);
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.send("next")).toEqual([1, "done"]);
  });
  it("does not leave a vs slide before its winner is shown", () => {
    const s = run(["vs", "memory"]);
    s.send("next");
    expect(s.send("finish", 5000)).toEqual([0, "done"]);
    expect(s.send("next", VS_WON_MS - 1)).toEqual([0, "done"]);
    expect(s.send("next", 1)).toEqual([1, "done"]);
  });
  it("ignores a second press inside the guard window", () => {
    const s = run(["race", "memory"]);
    s.send("next");
    expect(s.send("next", GUARD_MS - 1)).toEqual([0, "revealing"]);
  });
  it("does not skip the punchline when a press lands just as the reveal ends", () => {
    const s = run(["stat", "memory"]);
    s.send("next");
    s.send("finish", 1500);
    expect(s.send("next", 50)).toEqual([0, "done"]);
    expect(s.send("next")).toEqual([1, "done"]);
  });
});

describe("top 5", () => {
  it("shows one more place per press, then the full list, then moves on", () => {
    const s = run(["top5", "basic"]);
    expect(s.at()).toEqual([0, "setup"]);
    for (let step = 1; step < TOP5_STEPS; step++) {
      expect(s.send("next")).toEqual([0, "revealing"]);
      expect(s.step()).toBe(step);
    }
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.step()).toBe(TOP5_STEPS);
    expect(s.send("next")).toEqual([1, "done"]);
    expect(s.step()).toBe(0);
  });
  it("ignores a double click between places", () => {
    const s = run(["top5"]);
    s.send("next");
    s.send("next", 100);
    expect(s.step()).toBe(1);
  });
  it("starts over after leaving and coming back", () => {
    const s = run(["top5", "basic"]);
    s.send("next"); s.send("next"); s.send("skip"); s.send("back");
    expect(s.at()).toEqual([0, "setup"]);
    expect(s.step()).toBe(0);
  });
});

describe("jumping from the progress bars", () => {
  it("goes straight to any slide, forwards or back, and starts it fresh", () => {
    const s = run(["top5", "basic", "cards"]);
    s.send("next");
    expect(s.send("jump", 0, 2)).toEqual([2, "setup"]);
    expect(s.send("jump", 0, 0)).toEqual([0, "setup"]);
    expect(s.step()).toBe(0);
  });
  it("ignores a slide that does not exist", () => {
    const s = run(["basic"]);
    expect(s.send("jump", 0, 1)).toEqual([0, "done"]);
    expect(s.send("jump", 0)).toEqual([0, "done"]);
  });
});

describe("photo stack", () => {
  it("slides five photos away one press at a time, then moves on from the pile", () => {
    const s = run(["stack", "basic"]);
    expect(s.at()).toEqual([0, "setup"]);
    for (let gone = 1; gone < 5; gone++) {
      expect(s.send("next")).toEqual([0, "revealing"]);
      expect(s.step()).toBe(gone);
    }
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.step()).toBe(5);
    expect(s.send("next")).toEqual([1, "done"]);
  });
});

it("ignores presses while the photos of a stack are still flying in", () => {
  const s = run(["basic", "stack"]);
  s.send("next");
  expect(s.send("next", STACK_IN_MS - 1)).toEqual([1, "setup"]);
  expect(s.send("next", 1)).toEqual([1, "revealing"]);
});

describe("wordle", () => {
  it("turns over five rows one press at a time, then moves on", () => {
    const s = run(["wordle", "basic"]);
    expect(s.at()).toEqual([0, "setup"]);
    for (let row = 1; row < 5; row++) expect(s.send("next")).toEqual([0, "revealing"]);
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.step()).toBe(5);
    expect(s.send("next")).toEqual([1, "done"]);
  });
});

describe("grid of pictures", () => {
  it("ignores presses while the grid is still growing out of nothing", () => {
    const s = run(["basic", "grid"]);
    s.send("next");
    expect(s.send("next", GRID_OPEN_MS - 1)).toEqual([1, "setup"]);
    expect(s.send("next", 1)).toEqual([1, "revealing"]);
  });
  it("ignores presses while the card pack is still spinning in", () => {
    const s = run(["basic", "cards"]);
    s.send("next");
    expect(s.send("next", PACK_IN_MS - 1)).toEqual([1, "setup"]);
    expect(s.send("next", 1)).toEqual([1, "revealing"]);
  });
  it("finds five moments, ignoring presses while the camera is on its way, then scatters and moves on", () => {
    const s = run(["grid", "basic"]);
    expect(s.at()).toEqual([0, "setup"]);
    s.send("next");
    for (let moment = 2; moment <= 5; moment++) {
      s.send("next", GRID_MS - 1);
      expect(s.step()).toBe(moment - 1);
      s.send("next", 1);
      expect(s.step()).toBe(moment);
    }
    expect(s.at()).toEqual([0, "done"]);
    expect(s.send("next", GRID_MS - 1)).toEqual([0, "done"]);
    expect(s.send("next", 1)).toEqual([0, "done"]);
    expect(s.step()).toBe(GRID_SCATTER);
    expect(s.send("finish", 1500)).toEqual([1, "done"]);
  });
  const atLast = (slides: SlideKind[]): EngineState => ({ ...initialState(slides), step: 5, phase: "done", changedAt: 0 });
  it("scatters by itself when the last video ends, and a press at that moment does not cut it short", () => {
    const slides: SlideKind[] = ["grid", "basic", "basic"];
    const scattering = reducer(atLast(slides), { type: "ended", now: 9000 }, slides);
    expect([scattering.index, scattering.step]).toEqual([0, GRID_SCATTER]);
    expect(reducer(scattering, { type: "next", now: 9050 }, slides)).toBe(scattering);
    expect(reducer(scattering, { type: "ended", now: 9900 }, slides)).toBe(scattering);
    expect(reducer(scattering, { type: "next", now: 9900 }, slides).index).toBe(1);
  });
  it("keeps showing the last moment when there is no slide after it", () => {
    expect(reducer(atLast(["grid"]), { type: "ended", now: 9000 }, ["grid"]).step).toBe(5);
  });
});

describe("advent calendar", () => {
  it("opens and shuts thirteen doors, then ends on the last one", () => {
    const s = run(["calendar", "basic"]);
    for (let door = 1; door <= 14; door++) {
      s.send("next", DOOR_SHUT_MS);
      expect(s.step()).toBe(door * 2 - 1);
      s.send("next", DOOR_OPEN_MS - 1);
      expect(s.step()).toBe(door * 2 - 1);
      s.send("ended", 5000);
      expect([s.step(), ...s.at()]).toEqual([door * 2, 0, "revealing"]);
    }
    expect(s.send("next", DOOR_SHUT_MS)).toEqual([0, "done"]);
    expect(s.step()).toBe(CALENDAR_STEPS);
    expect(s.send("ended", 5000)).toEqual([1, "done"]);
  });
  it("shuts the open door on back, and a double press does not leave the slide", () => {
    const s = run(["basic", "calendar"]);
    s.send("next");
    s.send("next", CALENDAR_IN_MS - 1);
    expect(s.step()).toBe(0);
    s.send("next", 1);
    s.send("back", 2000);
    expect(s.step()).toBe(2);
    expect(s.send("back", 100)).toEqual([1, "revealing"]);
    expect(s.send("back", DOOR_SHUT_MS)).toEqual([0, "done"]);
  });
  it("can go straight to the last door, and stays there when it is the last slide", () => {
    const s = run(["calendar"]);
    expect(s.send("finish")).toEqual([0, "done"]);
    expect(s.send("ended", 5000)).toEqual([0, "done"]);
    expect(s.step()).toBe(CALENDAR_STEPS);
  });
});

describe("character cards", () => {
  it("opens the pack, slides eight cards away, shows the ranking, then moves on", () => {
    const s = run(["cards", "basic"]);
    expect(s.at()).toEqual([0, "setup"]);
    expect(s.send("next")).toEqual([0, "revealing"]);
    for (let gone = 1; gone < 8; gone++) expect(s.send("next", PACK_MS)).toEqual([0, "revealing"]);
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.step()).toBe(9);
    expect(s.send("next")).toEqual([1, "done"]);
  });
  it("keeps the first card in place until the pack has finished opening", () => {
    const s = run(["cards"]);
    s.send("next");
    s.send("next", PACK_MS - 1);
    expect(s.step()).toBe(1);
    s.send("next", 1);
    expect(s.step()).toBe(2);
    s.send("next", GUARD_MS);
    expect(s.step()).toBe(3);
  });
});

describe("kindOf", () => {
  it("tells the top 5 layouts apart", () => {
    const entries = Array.from({ length: 5 }, () => ({ label: "a" }));
    const top5 = { id: "t", type: "top5", theme: "ink", title: "t", entries } as const;
    expect(kindOf(top5)).toBe("top5");
    expect(kindOf({ ...top5, layout: "stack" })).toBe("stack");
    expect(kindOf({ ...top5, layout: "wordle" })).toBe("wordle");
    expect(kindOf({ ...top5, layout: "grid" })).toBe("grid");
  });
});

describe("fullscreen video", () => {
  it("moves a stack or grid to its next entry when a video ends, but a stack never off the slide", () => {
    for (const kind of ["stack", "grid"] as const) {
      const slides: SlideKind[] = [kind, "basic"];
      let s = { ...initialState(slides), step: kind === "grid" ? 1 : 0, phase: "revealing" as Phase };
      const ended = (now: number) => (s = reducer(s, { type: "ended", now }, slides) as typeof s);
      const first = s.step;
      expect(ended(10_000).step).toBe(first + 1);
      // Left over from the entry that was just replaced.
      expect(ended(10_100).step).toBe(first + 1);
      for (let now = 20_000; now < 100_000; now += 10_000) ended(now);
      expect([s.index, s.step, s.phase]).toEqual([0, kind === "grid" ? GRID_SCATTER : 5, "done"]);
    }
  });
  it("waits for a song to be chosen, then moves on by itself", () => {
    const s = run(["vote", "basic"]);
    expect(s.send("next")).toEqual([0, "setup"]);
    expect(s.send("finish")).toEqual([0, "setup"]);
    expect(s.send("reveal")).toEqual([0, "revealing"]);
    expect(s.send("next")).toEqual([0, "revealing"]);
    expect(s.send("finish")).toEqual([1, "done"]);
  });
  it("starts a bars slide by itself, lets a press finish it early, then waits", () => {
    const s = run(["basic", "bars", "basic"]);
    expect(s.send("next")).toEqual([1, "revealing"]);
    expect(s.send("next")).toEqual([1, "done"]);
    expect(s.send("back")).toEqual([0, "done"]);
    expect(s.send("next")).toEqual([1, "revealing"]);
    expect(s.send("finish")).toEqual([1, "done"]);
    expect(s.send("next")).toEqual([2, "done"]);
  });
  it("moves on when the video ends, and a press at that moment does not skip a slide", () => {
    const s = run(["video", "basic", "basic"]);
    expect(s.send("ended", 9000)).toEqual([1, "done"]);
    expect(s.send("next", 50)).toEqual([1, "done"]);
  });
  it("stays on the last slide when its video ends", () => {
    expect(run(["video"]).send("ended")).toEqual([0, "done"]);
  });
  it("ignores an ended event on any other slide", () => {
    expect(run(["basic", "basic"]).send("ended")).toEqual([0, "done"]);
  });
});

describe("games", () => {
  it.each(["guess", "break", "scratch"] as const)("%s blocks next until finished", (kind) => {
    const s = run([kind, "memory"]);
    expect(s.send("next")).toEqual([0, "setup"]);
    s.send("reveal");
    expect(s.send("next")).toEqual([0, "revealing"]);
    s.send("finish");
    expect(s.send("next")).toEqual([1, "done"]);
  });
  it("skip always moves on", () => {
    expect(run(["break", "memory"]).send("skip", 0)).toEqual([1, "done"]);
  });
});

describe("edges", () => {
  it("going back resets the previous slide", () => {
    const s = run(["stat", "memory"]);
    s.send("next"); s.send("next"); s.send("next");
    expect(s.send("back")).toEqual([0, "setup"]);
  });
  it("stays put at both ends", () => {
    const s = run(["intro", "summary"]);
    expect(s.send("back")).toEqual([0, "done"]);
    s.send("next");
    expect(s.send("next")).toEqual([1, "done"]);
    expect(s.send("skip")).toEqual([1, "done"]);
  });
  it("ignores a late finish from a slide already left", () => {
    const s = run(["stat", "stat"]);
    s.send("next"); s.send("skip");
    expect(s.send("finish")).toEqual([1, "setup"]);
  });
  it("restart returns to the first slide", () => {
    const s = run(["intro", "summary"]);
    s.send("next");
    expect(s.send("restart")).toEqual([0, "done"]);
  });
});

describe("transitions that hold a slide back", () => {
  const slides: SlideKind[] = ["basic", "cards", "basic"];
  const leads = [0, 0.8, 0];
  const at = (state: EngineState, type: "next" | "back" | "skip" | "jump", now: number, to?: number) => reducer(state, { type, now, to }, slides, leads);

  it("counts the guard from when the slide starts, so the pack still lands first", () => {
    const entered = at(initialState(slides), "next", 1000);
    expect(entered.lead).toBe(0.8);
    expect(at(entered, "next", 1000 + PACK_IN_MS + 700).step).toBe(0);
    expect(at(entered, "next", 1000 + PACK_IN_MS + 800).step).toBe(1);
  });
  it("can be skipped, and does not apply to going back or jumping", () => {
    const entered = at(initialState(slides), "next", 1000);
    expect(at(entered, "skip", 1001).index).toBe(2);
    expect(at(at(entered, "skip", 1001), "back", 2000).lead).toBe(0);
    expect(at(initialState(slides), "jump", 1000, 1).lead).toBe(0);
  });
});
