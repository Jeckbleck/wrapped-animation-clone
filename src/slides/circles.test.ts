import { describe, expect, it } from "vitest";
import { packCircles } from "./circles.ts";

describe.each([1, 1.5, 2.5, 0.7])("packCircles in an area of shape %f", (area) => {
  const circles = packCircles(8, area);
  it("makes each circle clearly smaller than the one ranked above it", () => {
    expect(circles).toHaveLength(8);
    for (let i = 1; i < 8; i++) expect(circles[i].radius).toBeLessThan(circles[i - 1].radius * 0.95);
  });
  it("never lets two circles touch", () => {
    circles.forEach((a, i) =>
      circles.slice(i + 1).forEach((b) => {
        expect(Math.hypot((a.x - b.x) * area, a.y - b.y)).toBeGreaterThan(a.radius + b.radius);
      }),
    );
  });
  it("keeps every circle inside the area", () => {
    for (const { x, y, radius } of circles) {
      expect(x * area - radius).toBeGreaterThanOrEqual(0);
      expect(x * area + radius).toBeLessThanOrEqual(area);
      expect(y - radius).toBeGreaterThanOrEqual(0);
      expect(y + radius).toBeLessThanOrEqual(1);
    }
  });
});
