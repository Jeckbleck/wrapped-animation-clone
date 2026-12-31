export const DOORS = 14;
export const LAST = DOORS - 1;
/** The date on the first door, so the last one is New Year's Eve. */
export const FIRST_DAY = 18;

/** In hundredths of the stage's width, which makes the stage 177.8 high. */
export type Box = { x: number; y: number; width: number; height: number };

export const STAGE_HEIGHT = (100 * 16) / 9;
const SIDE = 4;
const TOP = 9;
const BOTTOM = 4;
const GAP = 2;
const WIDTH = (100 - 2 * SIDE - 2 * GAP) / 3;
const HEIGHT = (STAGE_HEIGHT - TOP - BOTTOM - 5 * GAP) / 6;

/** The door in each place, row by row. Christmas Eve is two places wide, and the last one two by two. */
const WALL = [
  [4, 9, 1],
  [7, 0, 11],
  [LAST, LAST, 3],
  [LAST, LAST, 10],
  [12, 6, 6],
  [2, 8, 5],
];

/** Where each door stands on the wall. */
export const BOXES: Box[] = Array.from({ length: DOORS }, (_, door) => {
  const row = WALL.findIndex((places) => places.includes(door));
  const column = WALL[row].indexOf(door);
  const columns = WALL[row].filter((place) => place === door).length;
  const rows = WALL.filter((places) => places.includes(door)).length;
  return {
    x: SIDE + column * (WIDTH + GAP),
    y: TOP + row * (HEIGHT + GAP),
    width: columns * WIDTH + (columns - 1) * GAP,
    height: rows * HEIGHT + (rows - 1) * GAP,
  };
});

/** The first `count` doors opened: the ones that were clicked, and the lowest one still shut where nobody chose. */
export function opened(clicked: number[], count: number): number[] {
  const doors = clicked.slice(0, count);
  for (let door = 0; doors.length < Math.min(count, LAST); door++) if (!doors.includes(door)) doors.push(door);
  return doors;
}
