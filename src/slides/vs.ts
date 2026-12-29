export type VsMoment = { left: number; right: number; share: number };

/**
 * Both counts at time t (0 to 1), and the left side's share of the pie (0 to 1).
 * Counts never go down. The loser gets a head start and the winner overtakes late,
 * so nobody can call it early.
 */
export function vsAt(left: number, right: number, t: number): VsMoment {
  const early = 1 - (1 - t) ** 2.2;
  const late = t ** 1.6;
  const leftNow = left * (left <= right ? early : late);
  const rightNow = right * (right <= left ? early : late);
  const total = leftNow + rightNow;
  const actual = total > 0 ? leftNow / total : 0.5;
  // Eases away from 50/50 over the first quarter, then shows the true split of the counts.
  const settled = Math.min(1, t * 4);
  return { left: leftNow, right: rightNow, share: 0.5 + (actual - 0.5) * settled };
}
