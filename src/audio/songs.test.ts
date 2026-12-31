import { describe, expect, it } from "vitest";
import type { Slide } from "../content/schema.ts";
import { songFor } from "./songs.ts";

const basic = (id: string, music?: string): Slide => ({ id, type: "basic", theme: "ink", title: "t", music });
const slides: Slide[] = [
  basic("before"),
  { id: "vote", type: "vote", theme: "ink", title: "t", chosenText: "c", playUntil: "last", songs: ["a", "b", "c"].map((s) => ({ title: s, song: `${s}.mp3` })) },
  basic("one"),
  { id: "grid", type: "top5", layout: "grid", theme: "ink", entries: [] },
  basic("own", "own.mp3"),
  basic("last"),
  basic("after"),
];
const at = (index: number, step = 0, phase: "setup" | "revealing" | "done" = "done") => songFor(slides, { index, step, phase }, "b.mp3");

describe("songFor", () => {
  it("plays the chosen song from the moment it is picked until the last slide", () => {
    expect(at(0).src).toBeNull();
    expect(at(1, 0, "setup").src).toBeNull();
    expect(at(1, 0, "revealing").src).toBe("b.mp3");
    expect([2, 3, 5, 6].map((i) => at(i).src)).toEqual(["b.mp3", "b.mp3", "b.mp3", null]);
  });
  it("keeps the song from before the vote going until one is picked, unless the vote has its own", () => {
    const [, vote, ...rest] = slides;
    const from = (own?: string) => songFor([basic("before", "old.mp3"), { ...vote, music: own }, ...rest], { index: 1, step: 0, phase: "setup" }, null);
    expect(from()).toEqual({ src: "old.mp3", held: false, moment: "choosing" });
    expect(from("own.mp3").src).toBe("own.mp3");
    expect(at(1, 0, "revealing").moment).toBe("drop");
  });
  it("prefers a slide's own song, and is silent when nobody voted", () => {
    expect(at(4).src).toBe("own.mp3");
    expect(songFor(slides, { index: 2, step: 0, phase: "done" }, null).src).toBeNull();
  });
  it("holds the song on a grid after the first press", () => {
    expect(at(3, 0, "setup")).toEqual({ src: "b.mp3", held: false });
    expect(at(3, 1, "revealing")).toEqual({ src: "b.mp3", held: true });
  });
});
