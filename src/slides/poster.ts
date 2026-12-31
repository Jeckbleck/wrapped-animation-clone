export type Poster = { lines: string[]; size: number };

/** Height of a line, as a share of the letter size. Matches .poster in theme.css. */
export const LINE_HEIGHT = 0.88;
/** As large as the titles of other text slides get. */
export const LARGEST = 20;
/** Lines may be filled at least to this share of the width, so short words are not left alone on a line. */
const FILLED = 0.85;

const wrap = (words: string[], width: number, measure: (text: string) => number) => {
  const lines: string[] = [];
  for (const word of words) {
    const joined = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measure(joined) <= width) lines[lines.length - 1] = joined;
    else lines.push(word);
  }
  return lines;
};

/**
 * Breaks a title into lines between words, so that one size for all of them comes out as large as possible.
 * `measure` gives the width of a text at letter size 1.
 */
export function posterLines(title: string, width: number, height: number, measure: (text: string) => number): Poster {
  const words = title.split(/\s+/).filter(Boolean);
  let best: Poster = { lines: [], size: 0 };
  let bestLimit = 0;
  // Every width worth trying is that of some run of words.
  const widths = words.flatMap((_, from) => words.slice(from).map((_, count) => measure(words.slice(from, from + count + 1).join(" "))));
  for (const limit of widths.sort((a, b) => a - b)) {
    const lines = wrap(words, limit + 1e-6, measure);
    const size = Math.min(LARGEST, width / Math.max(...lines.map(measure)), height / (lines.length * LINE_HEIGHT));
    const same = Math.abs(size - best.size) < 1e-6;
    if (size > best.size + 1e-6 || (same && bestLimit < (width / size) * FILLED)) [best, bestLimit] = [{ lines, size }, limit];
  }
  return best;
}
