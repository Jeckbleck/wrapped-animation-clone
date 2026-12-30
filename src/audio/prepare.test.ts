import { describe, expect, it } from "vitest";
import { prepare } from "./prepare.ts";

describe("prepare", () => {
  it("skips the silence at the start and evens out the loudness", () => {
    const { start, gain } = prepare(new Float32Array([0, 0.001, 0.1, -0.25, 0.1]), 10);
    expect(start).toBeCloseTo(0.2);
    expect(gain).toBeCloseTo(4);
  });
  it("copes with a silent file", () => {
    expect(prepare(new Float32Array(3), 10)).toEqual({ start: 0, gain: 0 });
  });
});
