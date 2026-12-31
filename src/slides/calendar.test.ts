import { describe, expect, it } from "vitest";
import { BOXES, DOORS, LAST, opened, STAGE_HEIGHT } from "./calendar.ts";

describe("calendar wall", () => {
  it("fits every door on the stage without any touching", () => {
    expect(BOXES).toHaveLength(DOORS);
    BOXES.forEach((a, i) => {
      expect(a.x).toBeGreaterThan(0);
      expect(a.x + a.width).toBeLessThan(100);
      expect(a.y + a.height).toBeLessThan(STAGE_HEIGHT);
      for (const b of BOXES.slice(i + 1)) {
        expect(a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y).toBe(true);
      }
    });
  });
});

describe("opened", () => {
  it("opens the lowest door still shut when nobody chose one", () => {
    expect(opened([], 2)).toEqual([0, 1]);
    expect(opened([1], 3)).toEqual([1, 0, 2]);
  });
  it("leaves out a click that has not opened its door yet", () => {
    expect(opened([4, 7], 1)).toEqual([4]);
  });
  it("never opens the last door by itself", () => {
    expect(opened([], DOORS)).toHaveLength(DOORS - 1);
    expect(opened([], DOORS)).not.toContain(LAST);
  });
});
