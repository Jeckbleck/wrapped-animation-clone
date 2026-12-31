import { describe, expect, it } from "vitest";
import { LARGEST, LINE_HEIGHT, posterLines } from "./poster.ts";

const measure = (text: string) => text.length * 0.45;

describe("posterLines", () => {
  const title = "one extraordinarily long word among some rather short ones";
  it("keeps every word in order, inside the width and height", () => {
    for (const height of [30, 80, 150]) {
      const { lines, size } = posterLines(title, 84, height, measure);
      expect(lines.join(" ")).toBe(title);
      expect(lines.length * size * LINE_HEIGHT).toBeLessThanOrEqual(height + 0.001);
      for (const line of lines) expect(size * measure(line)).toBeLessThanOrEqual(84.001);
    }
  });
  it("is only as small as the longest word makes it, and never larger than other titles", () => {
    expect(posterLines(title, 84, 150, measure).size).toBeCloseTo(84 / measure("extraordinarily"));
    expect(posterLines("short one", 84, 150, measure).size).toBe(LARGEST);
  });
  it("does not leave short words alone on a line next to a long one", () => {
    const { lines } = posterLines("Despite transformation of summer, keep on moving & forever onward", 84, 148, measure);
    expect(lines).toEqual(["Despite", "transformation", "of summer,", "keep on", "moving &", "forever", "onward"]);
  });
  it("fills the width when every word is short", () => {
    const { lines, size } = posterLines("Summer ended, keep on moving & forever onward", 84, 148, measure);
    expect(size).toBe(LARGEST);
    expect(lines.every((line) => line.length > 2)).toBe(true);
  });
  it("copes with an empty title", () => {
    expect(posterLines("", 84, 100, measure).lines).toEqual([]);
  });
});
