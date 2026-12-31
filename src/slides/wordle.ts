export type Mark = "hit" | "near" | "miss";

const letters = (text: string) => [...text.toLocaleUpperCase("bg")].filter((c) => c !== " ");

/** Wordle's colours: right letter in the right place, right letter elsewhere, or not in the answer. Spaces are skipped. */
export function score(guess: string, answer: string): Mark[] {
  const target = letters(answer);
  const marks: Mark[] = letters(guess).map((c, i) => (c === target[i] ? "hit" : "miss"));
  // Each letter of the answer colours one tile at most.
  const left = target.filter((_, i) => marks[i] !== "hit");
  letters(guess).forEach((c, i) => {
    const found = left.indexOf(c);
    if (marks[i] === "hit" || found < 0) return;
    marks[i] = "near";
    left.splice(found, 1);
  });
  return marks;
}

/** Gaps between tiles, and the extra one between entries, as a share of a tile. */
export const TILE_GAP = 0.1;
export const ENTRY_GAP = 0.35;
/** Tiles never get wider than this share of the area. */
const LARGEST = 0.17;

const wrap = (words: string[], columns: number) => {
  const lines: string[] = [];
  for (const word of words) {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && [...joined].length <= columns) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
};

/** Of all rows together, in tiles. */
export const heightOf = (lines: string[][]) => {
  const rows = lines.flat().length;
  return rows + (rows - 1) * TILE_GAP + (lines.length - 1) * ENTRY_GAP;
};

/** Breaks each entry into lines, between words only, so that the tiles come out as large as possible. */
export function layOut(entries: string[], height: number): { lines: string[][]; tile: number } {
  const words = entries.map((entry) => entry.toLocaleUpperCase("bg").split(/\s+/).filter(Boolean));
  const longest = Math.max(1, ...words.flat().map((word) => [...word].length));
  const widest = Math.max(longest, ...words.map((w) => [...w.join(" ")].length));
  let best = { lines: [] as string[][], tile: 0 };
  for (let columns = longest; columns <= widest; columns++) {
    const lines = words.map((w) => wrap(w, columns));
    const tile = Math.min(LARGEST, 1 / (columns + (columns - 1) * TILE_GAP), height / heightOf(lines));
    if (tile > best.tile) best = { lines, tile };
  }
  return best;
}
