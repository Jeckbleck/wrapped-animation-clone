import { describe, expect, it } from "vitest";
import { describeRace, leaderAt, planRace, progress } from "./race.ts";

/** Repeatable random numbers. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const WINS = [72, 63, 60, 54, 65, 5, 1];

describe("race", () => {
  it("starts at nothing, ends on the full value and never goes back", () => {
    for (const pace of planRace(WINS, seeded(1))) {
      expect(progress(pace, 0)).toBe(0);
      expect(progress(pace, 1)).toBe(1);
      for (let t = 0; t < 1; t += 0.01) expect(progress(pace, t + 0.01)).toBeGreaterThanOrEqual(progress(pace, t));
    }
  });
  it("changes leader several times, and the winner only breaks away near the end", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const paces = planRace(WINS, seeded(seed));
      const { changes, settledAt } = describeRace(WINS, paces);
      expect(changes).toBeGreaterThanOrEqual(3);
      expect(settledAt).toBeGreaterThanOrEqual(0.8);
      expect(leaderAt(WINS, paces, 1)).toBe(0);
    }
  });
  it("copes with one runaway winner, ties and zeros", () => {
    for (const values of [[100, 1], [5, 5], [0, 3]]) expect(planRace(values, seeded(3))).toHaveLength(2);
  });
});
