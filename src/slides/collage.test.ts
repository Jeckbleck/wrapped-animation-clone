import { describe, expect, it } from "vitest";
import { arrange, type Spot } from "./collage.ts";

const mixes: Record<string, number[]> = {
  "all portrait": [0.75, 0.75, 0.75, 0.75, 0.75],
  "all landscape": [1.5, 1.5, 1.5, 1.5, 1.5],
  "mixed": [0.5625, 1.78, 1, 0.75, 1.33],
  "a panorama first": [3, 0.5, 0.75, 1.5, 1],
};
const areas = [1.1, 0.8, 2];
const cases = Object.entries(mixes).flatMap(([name, ratios]) => areas.map((area) => ({ name, ratios, area })));

const overlap = (a: Spot, b: Spot) =>
  Math.max(0, Math.min(a.x + a.width / 2, b.x + b.width / 2) - Math.max(a.x - a.width / 2, b.x - b.width / 2)) *
  Math.max(0, Math.min(a.y + a.height / 2, b.y + b.height / 2) - Math.max(a.y - a.height / 2, b.y - b.height / 2));

describe.each(cases)("arrange: $name in a $area area", ({ ratios, area }) => {
  const spots = arrange(ratios, area);
  it("keeps first place in the middle, with photos on both sides of it", () => {
    expect(spots[0].x).toBeCloseTo(0.5, 5);
    expect(Math.abs(spots[0].y - 0.5)).toBeLessThan(0.2);
    const around = spots.slice(1).map((s) => [s.x - 0.5, s.y - spots[0].y]);
    expect([0, 1].some((axis) => around.some((s) => s[axis] < -0.1) && around.some((s) => s[axis] > 0.1))).toBe(true);
  });
  it("makes every photo smaller than the one ranked above it", () => {
    const sizes = spots.map((s) => s.width * s.height);
    for (let i = 1; i < 5; i++) expect(sizes[i]).toBeLessThan(sizes[i - 1] * 0.85);
  });
  it("keeps every photo's shape and stays inside the area", () => {
    spots.forEach((s, i) => {
      expect((s.width * area) / s.height).toBeCloseTo(ratios[i], 5);
      expect(s.x - s.width / 2).toBeGreaterThanOrEqual(0);
      expect(s.x + s.width / 2).toBeLessThanOrEqual(1);
      expect(s.y - s.height / 2).toBeGreaterThanOrEqual(0);
      expect(s.y + s.height / 2).toBeLessThanOrEqual(1);
    });
  });
  it("overlaps every photo with a neighbour, but never hides more than a third", () => {
    spots.forEach((s, i) => {
      const covered = spots.reduce((sum, other, j) => (i === j ? sum : sum + overlap(s, other)), 0);
      expect(covered).toBeGreaterThan(0);
      expect(covered / (s.width * s.height)).toBeLessThan(0.34);
    });
  });
});
