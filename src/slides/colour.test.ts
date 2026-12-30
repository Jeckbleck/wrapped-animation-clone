import { describe, expect, it } from "vitest";
import { matchPicture } from "./colour.ts";

const fill = (...parts: [number, number, number, number][]) => parts.flatMap(([count, r, g, b]) => Array.from({ length: count }, () => [r, g, b, 255]).flat());
const read = (colour: string) => colour.match(/[\d.]+/g)!.map(Number);

describe("matching text to a picture", () => {
  it("takes the hue of the strongest colour", () => {
    const [, , blue] = read(matchPicture(fill([90, 20, 60, 200], [10, 200, 40, 30])).title);
    expect(blue).toBeGreaterThan(240);
    expect(blue).toBeLessThan(280);
    const [, , red] = read(matchPicture(fill([90, 200, 40, 30], [10, 20, 60, 200])).title);
    expect(red).toBeLessThan(45);
  });
  it("stays light, so it can be read on the dark edge", () => {
    for (const pixels of [fill([50, 10, 10, 30]), fill([50, 250, 240, 90])]) expect(read(matchPicture(pixels).title)[0]).toBeGreaterThan(0.8);
  });
  it("gives a grey picture nearly white text", () => {
    expect(read(matchPicture(fill([50, 90, 90, 90], [50, 10, 10, 10])).title)[1]).toBe(0);
  });
});
