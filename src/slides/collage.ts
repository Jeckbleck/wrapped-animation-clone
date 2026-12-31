/** Centre and size as fractions of the area, so 0.5 is the middle. */
export type Spot = { x: number; y: number; width: number; height: number };

/** Side lengths by rank, first place first. */
const SCALE = [1, 0.84, 0.7, 0.58, 0.48];
/** How deep one photo reaches over its neighbour, as a share of the smaller side. */
const DEPTH = 0.16;
const MAX_COVERED = 0.33;
/** Leaves room for the tilt. */
const FILL = 0.9;

const shared = (a: number, aSize: number, b: number, bSize: number) =>
  Math.max(0, Math.min(a + aSize / 2, b + bSize / 2) - Math.max(a - aSize / 2, b - bSize / 2));
const covers = (a: Spot, b: Spot) => shared(a.x, a.width, b.x, b.width) * shared(a.y, a.height, b.y, b.height);

const top = (spots: Spot[]) => Math.min(...spots.map((s) => s.y - s.height / 2));
const bottom = (spots: Spot[]) => Math.max(...spots.map((s) => s.y + s.height / 2));
/** The height of the smallest box in the shape of the area that holds every photo, with first place midway across. */
const reach = (spots: Spot[], area: number) =>
  Math.max(bottom(spots) - top(spots), (2 * Math.max(...spots.map((s) => Math.abs(s.x) + s.width / 2))) / area);

type Size = Pick<Spot, "width" | "height">;
const beside = (a: number, b: number) => (a + b) / 2 - DEPTH * Math.min(a, b);

/** The four other photos around first place: two above and two below, or one on each side. Turned, the first is two left and two right. */
function around(first: Size, [a, b, c, d]: Size[]): Spot[][] {
  const row = (left: Size, right: Size, side: 1 | -1): Spot[] => {
    const apart = beside(left.width, right.width);
    // Centres the pair as a whole, not the point where the two meet.
    const middle = (left.width - right.width) / 4;
    return [
      { ...left, x: middle - apart / 2, y: side * beside(first.height, left.height) },
      { ...right, x: middle + apart / 2, y: side * beside(first.height, right.height) },
    ];
  };
  return [
    [...row(a, b, -1), ...row(c, d, 1)],
    [
      { ...a, x: 0, y: -beside(first.height, a.height) },
      { ...b, x: 0, y: beside(first.height, b.height) },
      { ...c, x: -beside(first.width, c.width), y: 0 },
      { ...d, x: beside(first.width, d.width), y: 0 },
    ],
  ];
}

const turn = <T extends Size>(s: T): T => ({ ...s, width: s.height, height: s.width });
const orders = <T,>(items: T[]): T[][] =>
  items.length < 2 ? [items] : items.flatMap((item, i) => orders(items.filter((_, j) => j !== i)).map((rest) => [item, ...rest]));

/**
 * Lays photos in a loose pile with first place in the middle, where each overlaps a neighbour but stays visible.
 * Takes photo shapes (width / height, first place first) and the shape of the area.
 * Tries every order around first place and keeps the one that leaves the photos largest.
 */
export function arrange(ratios: number[], area: number): Spot[] {
  const [first, ...others] = ratios.map((ratio, rank) => ({
    width: SCALE[rank] * Math.sqrt(ratio),
    height: SCALE[rank] / Math.sqrt(ratio),
  }));
  const covered = (spot: Spot, all: Spot[]) =>
    all.reduce((sum, other) => (other === spot ? sum : sum + covers(spot, other)), 0) / (spot.width * spot.height);

  let best: { spots: Spot[]; cost: number } | undefined;
  for (const order of orders([0, 1, 2, 3])) {
    const sizes = order.map((i) => others[i]);
    const sideways = around(turn(first), sizes.map(turn)).map((spots) => spots.map((s) => ({ ...turn(s), x: s.y, y: s.x })));
    for (const placed of [...around(first, sizes), ...sideways]) {
      const spots: Spot[] = [{ x: 0, y: 0, ...first }];
      order.forEach((rank, i) => (spots[rank + 1] = placed[i]));
      const hidden = Math.max(...spots.map((spot) => covered(spot, spots)));
      const cost = reach(spots, area) + (hidden > MAX_COVERED ? 100 + hidden : 0);
      if (!best || cost < best.cost) best = { spots, cost };
    }
  }

  const { spots } = best!;
  const zoom = FILL / reach(spots, area);
  const middle = (top(spots) + bottom(spots)) / 2;
  return spots.map((s) => ({
    x: 0.5 + (s.x * zoom) / area,
    y: 0.5 + (s.y - middle) * zoom,
    width: (s.width * zoom) / area,
    height: s.height * zoom,
  }));
}
