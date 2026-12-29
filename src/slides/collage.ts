/** Centre and size as fractions of the area, so 0.5 is the middle. */
export type Spot = { x: number; y: number; width: number; height: number };

/** Side lengths by rank, first place first. */
const SCALE = [1, 0.84, 0.7, 0.58, 0.48];
/** How deep one photo reaches over its neighbour, as a share of the smaller side. */
const DEPTH = 0.16;
const MAX_COVERED = 0.3;
/** Leaves room for the tilt. */
const FILL = 0.9;

const shared = (a: number, aSize: number, b: number, bSize: number) =>
  Math.max(0, Math.min(a + aSize / 2, b + bSize / 2) - Math.max(a - aSize / 2, b - bSize / 2));
const covers = (a: Spot, b: Spot) => shared(a.x, a.width, b.x, b.width) * shared(a.y, a.height, b.y, b.height);

const bounds = (spots: Spot[]) => {
  const left = Math.min(...spots.map((s) => s.x - s.width / 2));
  const right = Math.max(...spots.map((s) => s.x + s.width / 2));
  const top = Math.min(...spots.map((s) => s.y - s.height / 2));
  const bottom = Math.max(...spots.map((s) => s.y + s.height / 2));
  return { left, top, width: right - left, height: bottom - top };
};

/**
 * Lays photos in a loose pile where each overlaps a neighbour but stays visible.
 * Takes photo shapes (width / height, first place first) and the shape of the area.
 * Each photo goes against an edge of one already placed, wherever the pile stays most compact.
 */
export function arrange(ratios: number[], area: number): Spot[] {
  const placed: Spot[] = [];
  const covered = (spot: Spot, others: Spot[]) =>
    others.reduce((sum, other) => sum + covers(spot, other), 0) / (spot.width * spot.height);

  ratios.forEach((ratio, rank) => {
    const width = SCALE[rank] * Math.sqrt(ratio);
    const height = SCALE[rank] / Math.sqrt(ratio);
    if (rank === 0) return placed.push({ x: 0, y: 0, width, height });

    let best: { spot: Spot; cost: number } | undefined;
    for (const near of placed) {
      const across = (near.width + width) / 2 - DEPTH * Math.min(near.width, width);
      const down = (near.height + height) / 2 - DEPTH * Math.min(near.height, height);
      for (let slide = -0.8; slide <= 0.81; slide += 0.1) {
        for (const [x, y] of [[across, slide * down], [-across, slide * down], [slide * across, down], [slide * across, -down]]) {
          const spot = { x: near.x + x, y: near.y + y, width, height };
          const all = [...placed, spot];
          const hidden = Math.max(...all.map((one) => covered(one, all.filter((other) => other !== one))));
          const box = bounds(all);
          const cost = Math.max(box.width / area, box.height) + (hidden > MAX_COVERED ? 100 + hidden : 0);
          if (!best || cost < best.cost) best = { spot, cost };
        }
      }
    }
    placed.push(best!.spot);
  });

  const box = bounds(placed);
  const zoom = FILL / Math.max(box.width / area, box.height);
  return placed.map((s) => ({
    x: 0.5 + ((s.x - box.left - box.width / 2) * zoom) / area,
    y: 0.5 + (s.y - box.top - box.height / 2) * zoom,
    width: (s.width * zoom) / area,
    height: s.height * zoom,
  }));
}
