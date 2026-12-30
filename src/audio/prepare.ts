/** Quieter than this share of the loudest point counts as silence. */
const SILENCE = 0.05;

/** Recordings differ in loudness and often start with silence. Finds where to start, in seconds, and what brings the peak to full volume. */
export function prepare(samples: Float32Array, rate: number) {
  const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);
  if (peak === 0) return { start: 0, gain: 0 };
  return { start: samples.findIndex((sample) => Math.abs(sample) >= peak * SILENCE) / rate, gain: 1 / peak };
}
