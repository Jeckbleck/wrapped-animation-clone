import { expect, it } from "vitest";
import { pitchAt } from "./climb.ts";

it("climbs three octaves and never goes down on the way", () => {
  expect(pitchAt(0)).toBe(220);
  expect(pitchAt(1)).toBeCloseTo(1760);
  for (let h = 0.01; h <= 1; h += 0.01) expect(pitchAt(h)).toBeGreaterThanOrEqual(pitchAt(h - 0.01));
});
