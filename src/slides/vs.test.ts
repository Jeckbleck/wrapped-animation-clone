import { describe, expect, it } from "vitest";
import { vsAt } from "./vs.ts";

const path = (left: number, right: number) =>
  Array.from({ length: 101 }, (_, i) => vsAt(left, right, i / 100));

describe("vsAt", () => {
  it("starts at zero with an even split", () => {
    expect(vsAt(30, 70, 0)).toEqual({ left: 0, right: 0, share: 0.5 });
  });
  it("ends on the exact numbers and the true split", () => {
    expect(vsAt(30, 70, 1)).toEqual({ left: 30, right: 70, share: 0.3 });
  });
  it.each([[30, 70], [53, 47], [1, 1000], [0, 5], [6, 6]])("%i against %i only ever counts up", (l, r) => {
    path(l, r).forEach((now, i, all) => {
      if (i === 0) return;
      expect(now.left).toBeGreaterThanOrEqual(all[i - 1].left);
      expect(now.right).toBeGreaterThanOrEqual(all[i - 1].right);
      expect(now.share).toBeGreaterThanOrEqual(0);
      expect(now.share).toBeLessThanOrEqual(1);
    });
  });
  it("lets the loser lead first, whichever side it is on", () => {
    expect(path(47, 53).some((p) => p.share > 0.55)).toBe(true);
    expect(path(53, 47).some((p) => p.share < 0.45)).toBe(true);
  });
  it("stays even for a tie", () => {
    expect(path(6, 6).every((p) => p.share === 0.5)).toBe(true);
  });
});
