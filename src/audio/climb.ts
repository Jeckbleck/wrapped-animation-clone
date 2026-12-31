import { audioContext } from "./context.ts";

/** Ticks on the way from the bottom of the chart to the top. */
export const TICKS = 48;
/** Faster than this they blur into a buzz. */
const GAP_SECONDS = 0.05;
const LOWEST = 220;
/** A major pentatonic scale, in half steps, so any two notes sound good together. */
const SCALE = [0, 2, 4, 7, 9];
const NOTES = 15;

/** The pitch at a height from 0 to 1, three octaves from bottom to top. */
export function pitchAt(height: number): number {
  const note = Math.min(NOTES, Math.max(0, Math.round(height * NOTES)));
  return LOWEST * 2 ** (Math.floor(note / SCALE.length) + SCALE[note % SCALE.length] / 12);
}

function pluck(out: AudioNode, at: number, pitch: number, force: number, seconds: number) {
  const audio = out.context;
  for (const [times, share, type] of [[1, 1, "triangle"], [4, 0.25, "sine"]] as const) {
    const tone = audio.createOscillator();
    tone.type = type;
    tone.frequency.value = pitch * times;
    const volume = audio.createGain();
    const fade = seconds / times;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(force * share, at + 0.004);
    volume.gain.exponentialRampToValueAtTime(0.001, at + fade);
    tone.connect(volume).connect(out);
    tone.start(at);
    tone.stop(at + fade + 0.02);
  }
}

/** Everything played through it can be stopped at once. */
function output(loudness: number) {
  const audio = audioContext();
  void audio.resume();
  const out = audio.createGain();
  out.gain.value = loudness;
  out.connect(audio.destination);
  return out;
}

/** Ticks as the highest bar rises, higher and higher. A new leader rings out an octave above. */
export function climb(loudness: number) {
  let out: GainNode | undefined;
  let ticked = 0;
  let last = -Infinity;
  let leader = -1;
  return (height: number, ahead: number) => {
    const audio = audioContext();
    const now = audio.currentTime;
    const overtaken = leader !== -1 && ahead !== leader;
    const tick = Math.floor(height * TICKS);
    if ((tick <= ticked && !overtaken) || now - last < GAP_SECONDS) return;
    ticked = Math.max(ticked, tick);
    leader = ahead;
    last = now;
    out ??= output(loudness);
    pluck(out, now, pitchAt(height), 0.6, 0.16);
    if (overtaken) pluck(out, now, pitchAt(height) * 2, 0.5, 0.35);
  };
}

/** The winner is known: a quick run up into a ringing chord. */
export function fanfare(loudness: number) {
  const out = output(loudness);
  chord(out, out.context.currentTime + 0.01);
}

const chord = (out: AudioNode, at: number) =>
  [440, 554.37, 659.25, 880].forEach((pitch, i) => pluck(out, at + i * 0.07, pitch, 0.8, 1.4));

export type TileNote = { at: number; bright: boolean };

/** One note per tile, climbing along the row. Bright ones ring out an octave above. `finale` is when the chord comes, if it does. Returns a way to stop. */
export function tileNotes(notes: TileNote[], loudness: number, finale?: number): () => void {
  const out = output(loudness);
  const start = out.context.currentTime + 0.01;
  notes.forEach(({ at, bright }, i) => {
    const pitch = pitchAt((0.8 * i) / Math.max(1, notes.length - 1));
    pluck(out, start + at, pitch, 0.6, 0.18);
    if (bright) pluck(out, start + at, pitch * 2, 0.5, 0.4);
  });
  if (finale !== undefined) chord(out, start + finale);
  return () => out.gain.setTargetAtTime(0, out.context.currentTime, 0.04);
}
