import { describe, expect, it } from "vitest";
import { along, COLUMNS, findWay, nearest, ROWS, shuffle, sizeAt, spread, takeNext } from "./grid.ts";

describe("sizes", () => {
  it("enlarges the middle picture, and the four around it half as much", () => {
    expect(sizeAt(0, 0)).toBe(2);
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(sizeAt(x, y)).toBe(1.5);
    for (const [x, y] of [[1, 1], [2, 0], [0, -3]]) expect(sizeAt(x, y)).toBe(1);
  });
  it("never lets neighbours overlap, wherever the camera is", () => {
    for (let d = -4; d <= 4; d += 0.05) {
      const between = spread(d + 1) - spread(d);
      expect(between).toBeGreaterThanOrEqual((sizeAt(d, 0) + sizeAt(d + 1, 0)) / 2 - 0.13);
    }
  });
});

describe("takeNext", () => {
  it("shows every picture before any comes back", () => {
    const queue = shuffle(["a", "b", "c", "d", "e"]);
    expect(new Set(Array.from({ length: 5 }, () => takeNext(queue, [], []))).size).toBe(5);
  });
  it("skips a picture already on the grid, or just next door when all are", () => {
    const queue = ["a", "b", "c"];
    expect(takeNext(queue, ["a", "b", undefined], ["a"])).toBe("c");
    expect(queue).toEqual(["a", "b", "c"]);
    expect(takeNext(queue, ["a", "b", "c"], ["a"])).toBe("b");
    expect(queue).toEqual(["a", "c", "b"]);
  });
  it("repeats when there is nothing else, and copes with no pictures", () => {
    expect(takeNext(["a"], ["a"], ["a"])).toBe("a");
    expect(takeNext([], [], [])).toBeUndefined();
  });
});

describe("findWay", () => {
  it("starts where the camera is and stops exactly on a cell that was off screen", () => {
    let at = { x: 0.37, y: -1.2 };
    for (let turn = 1; turn <= 5; turn++) {
      const way = findWay(at, turn);
      expect(along(way, 0).x).toBeCloseTo(at.x);
      expect(along(way, 0).y).toBeCloseTo(at.y);
      const end = way.at(-1)!;
      expect(along(way, 1).x).toBeCloseTo(end.x);
      expect(along(way, 1).y).toBeCloseTo(end.y);
      expect(Number.isInteger(end.x) && Number.isInteger(end.y)).toBe(true);
      // Half the stage, plus half a picture, in cells.
      const across = Math.abs(spread(end.x - at.x)) > (0.5 + 0.085) / 0.19;
      const down = Math.abs(spread(end.y - at.y)) > (16 / 9 / 2 + 0.10625) / 0.235;
      expect(across || down).toBe(true);
      at = end;
    }
  });
});

describe("nearest", () => {
  it("only moves a picture to another cell while it is off screen", () => {
    expect(spread(COLUMNS / 2)).toBeGreaterThan((0.5 + 0.085) / 0.19);
    expect(spread(ROWS / 2)).toBeGreaterThan((16 / 9 / 2 + 0.10625) / 0.235);
    expect([nearest(1, 0, 6), nearest(1, 3.9, 6), nearest(1, 4.1, 6), nearest(5, -1, 6)]).toEqual([1, 1, 7, -1]);
  });
});
