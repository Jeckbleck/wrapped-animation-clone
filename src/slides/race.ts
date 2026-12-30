/** Speeds at evenly spaced moments of the race. In between, the speed changes smoothly. */
export type Pace = number[];

const MOMENTS = 10;
const TRIES = 150;
/** When the winner should take the lead for good. */
const LATE = { from: 0.8, to: 0.94 };
/** More changes than this look like flicker. */
const MOST_CHANGES = 7;

/** Bursts and near-stops in turn, easing off at the finish. */
const makePace = (random: () => number): Pace =>
  Array.from({ length: MOMENTS + 1 }, (_, i) => (i === MOMENTS ? 0.1 : 0.08 + random() ** 2 * 2));

/** Share of the way covered at t. Both run from 0 to 1, and it never goes back. */
export function progress(pace: Pace, t: number): number {
  const last = pace.length - 1;
  const at = Math.min(1, Math.max(0, t)) * last;
  let covered = 0;
  let total = 0;
  for (let i = 0; i < last; i++) {
    const [from, to] = [pace[i], pace[i + 1]];
    const part = Math.min(1, Math.max(0, at - i));
    covered += from * part + ((to - from) * part * part) / 2;
    total += (from + to) / 2;
  }
  return at >= last ? 1 : covered / total;
}

/** Who is ahead at t, by position in the list. */
export const leaderAt = (values: number[], paces: Pace[], t: number): number => {
  const now = values.map((value, i) => value * progress(paces[i], t));
  return now.indexOf(Math.max(...now));
};

/** How often the lead changes hands, and when the winner takes it for good. */
export function describeRace(values: number[], paces: Pace[]) {
  let changes = 0;
  let settledAt = 0;
  let leader = -1;
  for (let t = 0.1; t < 1; t += 0.02) {
    const now = leaderAt(values, paces, t);
    if (leader !== -1 && now !== leader) {
      changes++;
      settledAt = t;
    }
    leader = now;
  }
  return { changes, settledAt };
}

/** Runs many made-up races and keeps the most exciting. Everyone still ends on their real value. */
export function planRace(values: number[], random: () => number = Math.random): Pace[] {
  let best: Pace[] = [];
  let bestScore = -1;
  for (let i = 0; i < TRIES; i++) {
    const paces = values.map(() => makePace(random));
    const { changes, settledAt } = describeRace(values, paces);
    const score = Math.min(changes, MOST_CHANGES) + (settledAt >= LATE.from && settledAt <= LATE.to ? 10 : 0);
    if (score > bestScore) [best, bestScore] = [paces, score];
  }
  return best;
}
