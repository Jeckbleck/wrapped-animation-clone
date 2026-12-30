export type Point = { x: number; y: number };

/** Pictures kept on hand. More than fit on screen, so each gets its next picture where nobody can see it. */
export const COLUMNS = 6;
export const ROWS = 8;

/** How large a picture is, from its distance to the middle: 2 there, 1.5 for the four around it, 1 for the rest. */
export const sizeAt = (dx: number, dy: number) => 1 + Math.max(0, 1 - (Math.abs(dx) + Math.abs(dy)) / 2);

/** Where a picture goes along one axis, in cells. Adds up the sizes on the way there, so growing pushes the others out. */
export function spread(d: number): number {
  const u = Math.abs(d);
  return Math.sign(d) * (u < 2 ? 2 * u - (u * u) / 4 : u + 1);
}

/** The cell nearest the camera that a picture on hand can stand in. It moves a whole loop at a time. */
export const nearest = (home: number, camera: number, loop: number) => home + loop * Math.round((camera - home) / loop);

export function shuffle<T>(items: T[]): T[] {
  const mixed = [...items];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

type Shown = (string | undefined)[];

/**
 * Takes the picture that has waited longest and puts it at the back of the queue.
 * Never one already on the grid. With too few pictures for that, at least not one right next door.
 */
export function takeNext(queue: string[], onGrid: Shown, beside: Shown): string | undefined {
  const unused = queue.findIndex((picture) => !onGrid.includes(picture));
  const free = unused >= 0 ? unused : queue.findIndex((picture) => !beside.includes(picture));
  const [picture] = queue.splice(Math.max(free, 0), 1);
  if (picture !== undefined) queue.push(picture);
  return picture;
}

/** Where each moment waits, in cells from the camera. Close, but just off screen in every direction. */
const HIDDEN: Point[] = [{ x: 3, y: 1 }, { x: -1, y: -4 }, { x: -3, y: 2 }, { x: 1, y: 4 }, { x: 3, y: -2 }];

/** A winding way from the current spot to the cell where moment number `turn` will be. */
export function findWay(from: Point, turn: number): Point[] {
  const hidden = HIDDEN[turn % HIDDEN.length];
  // Whole numbers, so the picture ends up exactly in the middle.
  const target = { x: Math.round(from.x) + hidden.x, y: Math.round(from.y) + hidden.y };
  const angle = turn * 2.4;
  const side = { x: Math.cos(angle), y: Math.sin(angle) };
  return [
    from,
    { x: from.x + side.x * 1.8, y: from.y + side.y * 1.8 },
    { x: target.x - side.y * 1.5, y: target.y + side.x * 1.5 },
    target,
  ];
}

/** A smooth curve through the points, with `t` from 0 to 1. */
export function along(points: Point[], t: number): Point {
  const last = points.length - 1;
  const i = Math.min(Math.floor(t * last), last - 1);
  const u = t * last - i;
  const [a, b, c, d] = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, last)]];
  const mix = (key: keyof Point) =>
    b[key] + 0.5 * u * (c[key] - a[key] + u * (2 * a[key] - 5 * b[key] + 4 * c[key] - d[key] + u * (3 * (b[key] - c[key]) + d[key] - a[key])));
  return { x: mix("x"), y: mix("y") };
}
