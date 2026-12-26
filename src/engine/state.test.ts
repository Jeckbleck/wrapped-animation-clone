import { describe, expect, it } from "vitest";
import { GUARD_MS, initialState, reducer, type EngineState, type SlideKind } from "./state.ts";

const run = (slides: SlideKind[]) => {
  let now = 0;
  let state: EngineState = initialState(slides);
  const send = (type: "next" | "back" | "skip" | "reveal" | "finish" | "restart", wait = GUARD_MS) => {
    now += wait;
    state = reducer(state, { type, now }, slides);
    return [state.index, state.phase];
  };
  return { send, at: () => [state.index, state.phase] };
};

describe("tap-to-reveal slides", () => {
  it("waits, reveals, finishes the animation, then moves on", () => {
    const s = run(["stat", "memory"]);
    expect(s.at()).toEqual([0, "setup"]);
    expect(s.send("next")).toEqual([0, "revealing"]);
    expect(s.send("next")).toEqual([0, "done"]);
    expect(s.send("next")).toEqual([1, "done"]);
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
