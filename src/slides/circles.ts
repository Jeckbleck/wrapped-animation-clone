/** x and y are fractions of the area's width and height. The radius is a fraction of its height. */
export type Circle = { x: number; y: number; radius: number };

const SHRINK = 0.88;
const GAP = 0.08;
const DIRECTIONS = 72;

/**
 * Packs circles that shrink by rank, first place first, without any touching.
 * Each goes beside one already placed, wherever the group fits the area's shape best.
 */
export function packCircles(count: number, area: number): Circle[] {
  const placed: Circle[] = [{ x: 0, y: 0, radius: 1 }];
  const box = (circles: Circle[]) => {
    const left = Math.min(...circles.map((c) => c.x - c.radius));
    const right = Math.max(...circles.map((c) => c.x + c.radius));
    const top = Math.min(...circles.map((c) => c.y - c.radius));
    const bottom = Math.max(...circles.map((c) => c.y + c.radius));
    return { left, top, width: right - left, height: bottom - top };
  };

  while (placed.length < count) {
    const radius = SHRINK ** placed.length;
    let best: { circle: Circle; cost: number } | undefined;
    for (const near of placed) {
      for (let i = 0; i < DIRECTIONS; i++) {
        const angle = (i / DIRECTIONS) * Math.PI * 2;
        const reach = near.radius + radius + GAP;
        const circle = { x: near.x + Math.cos(angle) * reach, y: near.y + Math.sin(angle) * reach, radius };
        const clash = placed.some(
          (c) => c !== near && Math.hypot(c.x - circle.x, c.y - circle.y) < c.radius + radius + GAP,
        );
        if (clash) continue;
        const { width, height } = box([...placed, circle]);
        // The second part breaks ties towards the middle.
        const cost = Math.max(width / area, height) + Math.hypot(circle.x / area, circle.y) * 0.05;
        if (!best || cost < best.cost) best = { circle, cost };
      }
    }
    placed.push(best!.circle);
  }

  const { left, top, width, height } = box(placed);
  const zoom = 0.96 / Math.max(width / area, height);
  return placed.map((c) => ({
    x: 0.5 + ((c.x - left - width / 2) * zoom) / area,
    y: 0.5 + (c.y - top - height / 2) * zoom,
    radius: c.radius * zoom,
  }));
}
